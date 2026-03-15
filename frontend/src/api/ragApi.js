const BASE_URL = '/api'

export async function uploadFile(file, onProgress) {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${BASE_URL}/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.detail || 'Upload failed')
  }

  return response.json()
}

export async function queryRAG(question, chatHistory = []) {
  const response = await fetch(`${BASE_URL}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, chat_history: chatHistory }),
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.detail || 'Query failed')
  }

  return response.json()
}

export async function* streamQuery(question, chatHistory = []) {
  const response = await fetch(`${BASE_URL}/query/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, chat_history: chatHistory, stream: true }),
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.detail || 'Stream query failed')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    const chunk = decoder.decode(value)
    const lines = chunk.split('\n')
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6))
          yield data
        } catch {}
      }
    }
  }
}

export async function getDocuments() {
  const res = await fetch(`${BASE_URL}/documents`)
  return res.json()
}

export async function clearDocuments() {
  const res = await fetch(`${BASE_URL}/documents`, { method: 'DELETE' })
  return res.json()
}

export async function getHealth() {
  const res = await fetch(`${BASE_URL}/health`)
  return res.json()
}
