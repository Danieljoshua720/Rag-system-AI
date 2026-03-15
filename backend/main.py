import logging
import json
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from config import settings
from file_processor import process_file, chunk_text
from vector_store import vector_store
from rag_pipeline import query_rag, stream_rag

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(
    title="RAG System API",
    description="Production-grade Retrieval-Augmented Generation API powered by Groq",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Startup: try loading existing index ──────────────────────────────────────
@app.on_event("startup")
async def startup_event():
    loaded = vector_store.load()
    if loaded:
        logger.info("Loaded existing FAISS index on startup.")
    else:
        logger.info("No existing index found. Starting fresh.")


# ── Schemas ──────────────────────────────────────────────────────────────────
class QueryRequest(BaseModel):
    question: str
    chat_history: Optional[List[dict]] = []
    stream: Optional[bool] = False


class QueryResponse(BaseModel):
    answer: str
    sources: List[str]
    context_chunks: int


# ── Routes ───────────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "RAG System API is running 🚀"}


@app.get("/health", tags=["Health"])
def health():
    stats = vector_store.stats()
    return {
        "status": "healthy",
        "groq_model": settings.GROQ_MODEL,
        "index_ready": stats["index_ready"],
        "total_chunks": stats["total_chunks"],
        "total_files": stats["total_files"],
    }


@app.post("/upload", tags=["Documents"])
async def upload_file(file: UploadFile = File(...)):
    allowed = {".pdf", ".txt", ".csv", ".docx"}
    ext = "." + file.filename.split(".")[-1].lower()

    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}. Allowed: {allowed}")

    try:
        file_bytes = await file.read()
        if len(file_bytes) > 20 * 1024 * 1024:  # 20MB limit
            raise HTTPException(status_code=413, detail="File too large. Max 20MB.")

        text = process_file(file.filename, file_bytes)
        chunks = chunk_text(text, settings.CHUNK_SIZE, settings.CHUNK_OVERLAP)
        count = vector_store.add_documents(chunks, file.filename)

        # Save index after upload
        vector_store.save()

        return {
            "status": "success",
            "filename": file.filename,
            "chunks_added": count,
            "total_chunks": vector_store.stats()["total_chunks"]
        }

    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.error(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail="Failed to process file.")


@app.post("/query", response_model=QueryResponse, tags=["Query"])
def query(req: QueryRequest):
    if not vector_store.stats()["index_ready"]:
        raise HTTPException(status_code=400, detail="No documents uploaded yet. Please upload files first.")
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    try:
        result = query_rag(req.question, req.chat_history)
        return result
    except Exception as e:
        logger.error(f"Query error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate answer.")


@app.post("/query/stream", tags=["Query"])
def query_stream(req: QueryRequest):
    if not vector_store.stats()["index_ready"]:
        raise HTTPException(status_code=400, detail="No documents uploaded yet.")
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    def generate():
        try:
            stream, sources = stream_rag(req.question, req.chat_history)
            # First send sources as metadata
            yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"
            for chunk in stream:
                delta = chunk.choices[0].delta.content
                if delta:
                    yield f"data: {json.dumps({'type': 'token', 'content': delta})}\n\n"
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


@app.get("/documents", tags=["Documents"])
def list_documents():
    stats = vector_store.stats()
    return {
        "files": stats["files"],
        "total_files": stats["total_files"],
        "total_chunks": stats["total_chunks"]
    }


@app.delete("/documents", tags=["Documents"])
def clear_documents():
    vector_store.clear()
    import shutil, os
    if os.path.exists(settings.FAISS_INDEX_PATH):
        shutil.rmtree(settings.FAISS_INDEX_PATH)
    return {"status": "success", "message": "All documents cleared."}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
