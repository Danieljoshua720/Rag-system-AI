<<<<<<< HEAD
# Rag-system-AI 
=======
# 🧠 RAG System — Production Grade 

A full-stack **Retrieval-Augmented Generation (RAG)** system powered by **Groq (llama-3.3-70b-versatile)**, **FAISS**, and **Sentence Transformers** — with a **FastAPI** backend and **React + Vite** frontend.

---

## 🚀 Features

- 📄 **Multi-format ingestion** — PDF, TXT, CSV, DOCX (up to 20MB)
- ⚡ **Groq-powered inference** — Ultra-fast LLM responses via llama-3.3-70b-versatile
- 🔍 **FAISS semantic search** — Vector similarity retrieval with HuggingFace embeddings
- 🌊 **Streaming responses** — Real-time token-by-token output via SSE
- 💬 **Multi-turn chat** — Maintains conversation history context
- 🧠 **Anti-hallucination** — Strictly grounded answers from uploaded documents
- 💾 **Persistent index** — FAISS index saved to disk and reloaded on startup
- 🎨 **Production UI** — Dark-themed React frontend with drag-and-drop upload

---

## 📁 Project Structure

```
rag-system/
├── backend/
│   ├── main.py              # FastAPI app + all routes
│   ├── rag_pipeline.py      # Groq LLM + RAG query logic
│   ├── vector_store.py      # FAISS index manager
│   ├── file_processor.py    # PDF/TXT/CSV/DOCX text extractor
│   ├── config.py            # Settings via .env
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Root layout + sidebar + routing
│   │   ├── App.css          # Full dark-theme styles
│   │   ├── main.jsx         # React entry point
│   │   ├── components/
│   │   │   ├── FileUpload.jsx    # Drag & drop file upload
│   │   │   ├── ChatWindow.jsx    # Chat UI with streaming
│   │   │   └── MessageBubble.jsx # Message rendering + markdown
│   │   └── api/
│   │       └── ragApi.js    # All API calls to backend
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .env.example
└── README.md
```

---

## ⚙️ Setup & Installation

### 1. Clone / Download the project

```bash
cd rag-system
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv

# Activate virtualenv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Configure Environment

```bash
# In the root rag-system/ folder
cp .env.example .env
```

Edit `.env` and add your Groq API key:
```
GROQ_API_KEY=your_actual_groq_api_key_here
```

> Get your free Groq API key at: https://console.groq.com

### 4. Run the Backend

```bash
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be live at: `http://localhost:8000`
API docs at: `http://localhost:8000/docs`

### 5. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will be live at: `http://localhost:3000`

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| GET | `/health` | System status + stats |
| POST | `/upload` | Upload a document |
| POST | `/query` | Ask a question (sync) |
| POST | `/query/stream` | Ask a question (streaming SSE) |
| GET | `/documents` | List all uploaded documents |
| DELETE | `/documents` | Clear all documents |

### Example — Upload a file
```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@your_document.pdf"
```

### Example — Query
```bash
curl -X POST http://localhost:8000/query \
  -H "Content-Type: application/json" \
  -d '{"question": "What is this document about?"}'
```

---

## 🧪 How RAG Works (Pipeline)

```
User uploads PDF/TXT/CSV/DOCX
        ↓
Text Extraction (PyPDF2 / python-docx / csv / txt)
        ↓
Text Chunking (1000 chars, 200 overlap)
        ↓
Embedding Generation (all-MiniLM-L6-v2 via SentenceTransformers)
        ↓
FAISS Index Storage (saved to disk)
        ↓
User asks a question
        ↓
Query Embedding → FAISS Semantic Search → Top-5 Chunks
        ↓
Prompt = System + Chat History + Retrieved Context + Question
        ↓
Groq LLM (llama-3.3-70b-versatile) → Streamed Answer
        ↓
Sources shown to user
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| LLM | Groq — llama-3.3-70b-versatile |
| Embeddings | sentence-transformers/all-MiniLM-L6-v2 |
| Vector DB | FAISS (CPU) |
| Backend | FastAPI + Uvicorn |
| Frontend | React 18 + Vite |
| Styling | Pure CSS (no Tailwind) |
| Streaming | Server-Sent Events (SSE) |
| File Parsing | PyPDF2, python-docx, csv, txt |

---

## 🔧 Configuration

All settings are in `backend/config.py` and overridable via `.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `GROQ_API_KEY` | — | **Required** — your Groq key |
| `GROQ_MODEL` | llama-3.3-70b-versatile | Groq model to use |
| `CHUNK_SIZE` | 1000 | Characters per chunk |
| `CHUNK_OVERLAP` | 200 | Overlap between chunks |
| `TOP_K` | 5 | Chunks retrieved per query |

---

## 📦 Production Deployment Tips

### Backend (e.g. Railway, Render, EC2)
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 2
```

### Frontend (e.g. Vercel, Netlify)
```bash
npm run build
# Deploy the dist/ folder
# Set VITE_API_URL env var to your backend URL
```

Update `vite.config.js` proxy target to your deployed backend URL for production.

---

## 🐛 Troubleshooting

| Issue | Fix |
|-------|-----|
| `GROQ_API_KEY not set` | Add key to `.env` file |
| `No documents uploaded` | Upload files via UI or `/upload` endpoint |
| Embeddings slow on first run | Model downloads once (~90MB), cached after |
| CORS error | Check `ALLOWED_ORIGINS` in `config.py` |
| Large PDF fails | File limit is 20MB — split large PDFs |

---

## 📜 License

MIT — Free to use, modify, and deploy.
>>>>>>> f254b6e (Initial import from local rag-system)
