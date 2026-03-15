import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { uploadFile } from '../api/ragApi'

const ACCEPTED = {
  'application/pdf': ['.pdf'],
  'text/plain': ['.txt'],
  'text/csv': ['.csv'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
}

export default function FileUpload({ onUploadSuccess }) {
  const [uploading, setUploading] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [error, setError] = useState(null)

  const onDrop = useCallback(async (acceptedFiles) => {
    setError(null)
    for (const file of acceptedFiles) {
      setUploading(true)
      try {
        const result = await uploadFile(file)
        setUploadedFiles(prev => [...prev, { name: file.name, chunks: result.chunks_added, status: 'success' }])
        onUploadSuccess?.(result)
      } catch (err) {
        setError(err.message)
        setUploadedFiles(prev => [...prev, { name: file.name, status: 'error', error: err.message }])
      } finally {
        setUploading(false)
      }
    }
  }, [onUploadSuccess])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    multiple: true,
    disabled: uploading,
  })

  return (
    <div className="upload-section">
      <div
        {...getRootProps()}
        className={`dropzone ${isDragActive ? 'drag-active' : ''} ${uploading ? 'uploading' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="dropzone-content">
          <div className="upload-icon">
            {uploading ? (
              <div className="spinner" />
            ) : (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            )}
          </div>
          {uploading ? (
            <p className="dropzone-text">Processing document...</p>
          ) : isDragActive ? (
            <p className="dropzone-text">Drop files here</p>
          ) : (
            <>
              <p className="dropzone-text">Drop files or <span className="highlight">browse</span></p>
              <p className="dropzone-hint">PDF, TXT, CSV, DOCX · Max 20MB</p>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="upload-error">
          <span>⚠ {error}</span>
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <ul className="file-list">
          {uploadedFiles.map((f, i) => (
            <li key={i} className={`file-item ${f.status}`}>
              <div className="file-info">
                <span className="file-icon">{f.status === 'success' ? '✓' : '✕'}</span>
                <span className="file-name">{f.name}</span>
              </div>
              {f.status === 'success' && (
                <span className="file-chunks">{f.chunks} chunks</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
