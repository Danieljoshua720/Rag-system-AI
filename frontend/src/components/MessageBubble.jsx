import ReactMarkdown from 'react-markdown'

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user'
  const isError = message.isError

  return (
    <div className={`message-row ${isUser ? 'user-row' : 'assistant-row'}`}>
      <div className={`avatar ${isUser ? 'user-avatar' : 'bot-avatar'}`}>
        {isUser ? 'U' : 'AI'}
      </div>

      <div className={`bubble ${isUser ? 'user-bubble' : 'bot-bubble'} ${isError ? 'error-bubble' : ''}`}>
        {isUser ? (
          <p>{message.content}</p>
        ) : (
          <div className="markdown-body">
            <ReactMarkdown>{message.content || '...'}</ReactMarkdown>
          </div>
        )}

        {message.sources?.length > 0 && (
          <div className="sources">
            <span className="sources-label">Sources:</span>
            {message.sources.map((s, i) => (
              <span key={i} className="source-tag">{s}</span>
            ))}
          </div>
        )}

        {message.streaming && (
          <span className="cursor-blink">▋</span>
        )}
      </div>
    </div>
  )
}
