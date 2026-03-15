import { useState, useRef, useEffect } from 'react'
import MessageBubble from './MessageBubble'
import { streamQuery } from '../api/ragApi'

export default function ChatWindow({ hasDocuments }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const getChatHistory = () =>
    messages
      .filter(m => !m.isError && !m.streaming)
      .map(m => ({ role: m.role, content: m.content }))

  const sendMessage = async () => {
    const question = input.trim()
    if (!question || isLoading) return

    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: question, id: Date.now() }])
    setIsLoading(true)

    const botMsgId = Date.now() + 1
    setMessages(prev => [...prev, {
      role: 'assistant', content: '', sources: [], streaming: true, id: botMsgId
    }])

    try {
      const history = getChatHistory()
      let fullContent = ''
      let sources = []

      for await (const event of streamQuery(question, history)) {
        if (event.type === 'sources') {
          sources = event.sources
          setMessages(prev => prev.map(m =>
            m.id === botMsgId ? { ...m, sources } : m
          ))
        } else if (event.type === 'token') {
          fullContent += event.content
          setMessages(prev => prev.map(m =>
            m.id === botMsgId ? { ...m, content: fullContent } : m
          ))
        } else if (event.type === 'done') {
          setMessages(prev => prev.map(m =>
            m.id === botMsgId ? { ...m, streaming: false } : m
          ))
        } else if (event.type === 'error') {
          setMessages(prev => prev.map(m =>
            m.id === botMsgId
              ? { ...m, content: event.message, streaming: false, isError: true }
              : m
          ))
        }
      }
    } catch (err) {
      setMessages(prev => prev.map(m =>
        m.id === botMsgId
          ? { ...m, content: err.message, streaming: false, isError: true }
          : m
      ))
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearChat = () => setMessages([])

  return (
    <div className="chat-window">
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            {hasDocuments ? (
              <>
                <div className="empty-icon">💬</div>
                <p>Documents loaded. Ask anything!</p>
                <div className="suggestions">
                  {['Summarize the document', 'What are the key points?', 'List the main topics'].map(s => (
                    <button key={s} className="suggestion-btn" onClick={() => setInput(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="empty-icon">📄</div>
                <p>Upload a document to get started</p>
              </>
            )}
          </div>
        )}

        {messages.map(msg => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-area">
        {messages.length > 0 && (
          <button className="clear-btn" onClick={clearChat} title="Clear chat">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            </svg>
          </button>
        )}
        <div className="input-wrapper">
          <textarea
            ref={inputRef}
            className="chat-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={hasDocuments ? "Ask a question about your documents..." : "Upload documents first..."}
            disabled={!hasDocuments || isLoading}
            rows={1}
          />
          <button
            className={`send-btn ${isLoading ? 'loading' : ''}`}
            onClick={sendMessage}
            disabled={!hasDocuments || isLoading || !input.trim()}
          >
            {isLoading ? (
              <div className="spinner-small" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </button>
        </div>
        <p className="input-hint">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  )
}
