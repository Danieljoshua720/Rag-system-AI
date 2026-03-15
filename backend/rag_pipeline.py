import logging
from typing import List, AsyncGenerator
from groq import Groq

from config import settings
from vector_store import vector_store

logger = logging.getLogger(__name__)

client = Groq(api_key=settings.GROQ_API_KEY)

SYSTEM_PROMPT = """You are an expert document assistant powered by a Retrieval-Augmented Generation (RAG) system.

Your job is to answer questions ONLY based on the provided document context.

Rules:
1. Answer strictly from the provided context. Do NOT use outside knowledge.
2. If the answer is not in the context, say: "I couldn't find this information in the uploaded documents."
3. Be concise, accurate, and structured.
4. If quoting, mention the source document.
5. If the question is ambiguous, ask for clarification.
6. Never hallucinate or fabricate information.
"""

def build_context(results: list) -> str:
    if not results:
        return "No relevant context found."
    context_parts = []
    for i, (chunk, meta, score) in enumerate(results, 1):
        context_parts.append(
            f"[Source {i}: {meta['filename']}]\n{chunk}"
        )
    return "\n\n---\n\n".join(context_parts)


def query_rag(question: str, chat_history: List[dict] = None) -> str:
    """Synchronous RAG query."""
    results = vector_store.search(question, top_k=settings.TOP_K)
    context = build_context(results)

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

    if chat_history:
        messages.extend(chat_history[-6:])  # last 3 turns

    messages.append({
        "role": "user",
        "content": f"Context from documents:\n{context}\n\nQuestion: {question}"
    })

    response = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=messages,
        temperature=0.2,
        max_tokens=1024,
    )

    answer = response.choices[0].message.content
    sources = list(set(meta["filename"] for _, meta, _ in results))

    return {
        "answer": answer,
        "sources": sources,
        "context_chunks": len(results)
    }


def stream_rag(question: str, chat_history: List[dict] = None) -> AsyncGenerator:
    """Streaming RAG query."""
    results = vector_store.search(question, top_k=settings.TOP_K)
    context = build_context(results)
    sources = list(set(meta["filename"] for _, meta, _ in results))

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if chat_history:
        messages.extend(chat_history[-6:])
    messages.append({
        "role": "user",
        "content": f"Context from documents:\n{context}\n\nQuestion: {question}"
    })

    stream = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=messages,
        temperature=0.2,
        max_tokens=1024,
        stream=True,
    )

    return stream, sources
