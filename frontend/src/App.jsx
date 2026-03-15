import { useState, useEffect } from 'react'
import FileUpload from './components/FileUpload'
import ChatWindow from './components/ChatWindow'
import { getDocuments, clearDocuments, getHealth } from './api/ragApi'
import './App.css'

export default function App() {
  const [documents, setDocuments] = useState([])
  const [health, setHealth] = useState(null)
  const [activeTab, setActiveTab] = useState('chat')
  const [clearing, setClearing] = useState(false)

  const fetchStatus = async () => {
    try {
      const [docs, h] = await Promise.all([getDocuments(), getHealth()])
      setDocuments(docs.files || [])
      setHealth(h)
    } catch {}
  }

  useEffect(() => {
    fetchStatus()
  }, [])

  const handleUploadSuccess = () => {
    fetchStatus()
    setActiveTab('chat')
  }

  const handleClear = async () => {
    if (!confirm('Clear all uploaded documents?')) return
    setClearing(true)
    try {
      await clearDocuments()
      setDocuments([])
      setHealth(prev => prev ? { ...prev, index_ready: false, total_chunks: 0, total_files: 0 } : null)
    } finally {
      setClearing(false)
    }
  }

  const hasDocuments = documents.length > 0

  return (
    <div className="app">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo">
            <div className="logo-mark">R</div>
            <div>
              <span className="logo-title">RAG System</span>
              <span className="logo-sub">Powered by Groq</span>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="status-card">
          <div className={`status-dot ${hasDocuments ? 'active' : 'inactive'}`} />
          <div className="status-text">
            <span className="status-label">{hasDocuments ? 'Ready' : 'No documents'}</span>
            {health && (
              <span className="status-model">{health.groq_model?.split('-').slice(0,3).join('-')}</span>
            )}
          </div>
        </div>

        {/* Stats */}
        {health && (
          <div className="stats-grid">
            <div className="stat">
              <span className="stat-val">{health.total_files}</span>
              <span className="stat-lbl">Files</span>
            </div>
            <div className="stat">
              <span className="stat-val">{health.total_chunks}</span>
              <span className="stat-lbl">Chunks</span>
            </div>
          </div>
        )}

        {/* Document list */}
        {documents.length > 0 && (
          <div className="doc-list">
            <div className="doc-list-header">
              <span>Documents</span>
              <button className="clear-docs-btn" onClick={handleClear} disabled={clearing}>
                {clearing ? '...' : 'Clear all'}
              </button>
            </div>
            {documents.map((doc, i) => (
              <div key={i} className="doc-item">
                <span className="doc-icon">{getFileIcon(doc)}</span>
                <span className="doc-name">{doc}</span>
              </div>
            ))}
          </div>
        )}

        {/* Nav */}
        <nav className="sidebar-nav">
          <button
            className={`nav-btn ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            Chat
          </button>
          <button
            className={`nav-btn ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Upload
          </button>
        </nav>

        <div className="sidebar-footer">
          <span>llama-3.3-70b · FAISS</span>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="main">
        {activeTab === 'chat' ? (
          <ChatWindow hasDocuments={hasDocuments} />
        ) : (
          <div className="upload-page">
            <div className="upload-header">
              <h2>Upload Documents</h2>
              <p>Supports PDF, TXT, CSV, and DOCX files up to 20MB</p>
            </div>
            <FileUpload onUploadSuccess={handleUploadSuccess} />
          </div>
        )}
      </main>
    </div>
  )
}

function getFileIcon(filename) {
  const ext = filename.split('.').pop().toLowerCase()
  const icons = { pdf: '📕', txt: '📄', csv: '📊', docx: '📝' }
  return icons[ext] || '📄'
}
