import os
import pickle
import logging
import numpy as np
from typing import List, Tuple, Optional
from sentence_transformers import SentenceTransformer
import faiss

from config import settings

logger = logging.getLogger(__name__)


class VectorStore:
    def __init__(self):
        self.model = SentenceTransformer(settings.EMBEDDING_MODEL)
        self.dimension = 384  # all-MiniLM-L6-v2 output dim
        self.index: Optional[faiss.Index] = None
        self.chunks: List[str] = []
        self.metadata: List[dict] = []

    def _embed(self, texts: List[str]) -> np.ndarray:
        embeddings = self.model.encode(texts, convert_to_numpy=True, show_progress_bar=False)
        return embeddings.astype("float32")

    def add_documents(self, chunks: List[str], filename: str) -> int:
        if not chunks:
            raise ValueError("No chunks to add.")

        embeddings = self._embed(chunks)

        if self.index is None:
            self.index = faiss.IndexFlatL2(self.dimension)

        self.index.add(embeddings)
        start_idx = len(self.chunks)
        self.chunks.extend(chunks)
        for i, chunk in enumerate(chunks):
            self.metadata.append({
                "chunk_id": start_idx + i,
                "filename": filename,
                "chunk_preview": chunk[:100]
            })

        logger.info(f"Added {len(chunks)} chunks from '{filename}'. Total: {len(self.chunks)}")
        return len(chunks)

    def search(self, query: str, top_k: int = 5) -> List[Tuple[str, dict, float]]:
        if self.index is None or len(self.chunks) == 0:
            return []

        query_vec = self._embed([query])
        distances, indices = self.index.search(query_vec, min(top_k, len(self.chunks)))

        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx == -1:
                continue
            results.append((self.chunks[idx], self.metadata[idx], float(dist)))

        return results

    def save(self, path: str = settings.FAISS_INDEX_PATH):
        os.makedirs(path, exist_ok=True)
        faiss.write_index(self.index, os.path.join(path, "index.faiss"))
        with open(os.path.join(path, "chunks.pkl"), "wb") as f:
            pickle.dump({"chunks": self.chunks, "metadata": self.metadata}, f)
        logger.info(f"Vector store saved to {path}")

    def load(self, path: str = settings.FAISS_INDEX_PATH) -> bool:
        index_path = os.path.join(path, "index.faiss")
        chunks_path = os.path.join(path, "chunks.pkl")
        if not os.path.exists(index_path):
            return False
        self.index = faiss.read_index(index_path)
        with open(chunks_path, "rb") as f:
            data = pickle.load(f)
        self.chunks = data["chunks"]
        self.metadata = data["metadata"]
        logger.info(f"Vector store loaded: {len(self.chunks)} chunks")
        return True

    def clear(self):
        self.index = None
        self.chunks = []
        self.metadata = []
        logger.info("Vector store cleared.")

    def stats(self) -> dict:
        files = list(set(m["filename"] for m in self.metadata))
        return {
            "total_chunks": len(self.chunks),
            "total_files": len(files),
            "files": files,
            "index_ready": self.index is not None
        }


# Singleton
vector_store = VectorStore()
