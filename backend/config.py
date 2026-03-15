import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    # IMPORTANT: set GROQ_API_KEY in your environment (e.g., .env) and do not commit it.
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"

    # Chunking
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200

    # Retrieval
    TOP_K: int = 5

    # FAISS index path
    FAISS_INDEX_PATH: str = "faiss_index"

    # CORS
    ALLOWED_ORIGINS: list = ["http://localhost:3000", "http://localhost:5173"]

settings = Settings()
