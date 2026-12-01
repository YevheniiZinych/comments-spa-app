export type PresenceSession = {
  id: string
  username: string | null
}

export type Presence = {
  count: number
  sessions: PresenceSession[]
}

type PresenceHandler = (presence: Presence) => void
type CommentHandler = () => void

const WS_URL = 'wss://comments-api-m5oh.onrender.com/ws'
const listeners = new Set<PresenceHandler>()
const commentListeners = new Set<CommentHandler>()

let socket: WebSocket | null = null
let retry: number | undefined
let joinedName = ''

export function subscribePresence(handler: PresenceHandler) {
  listeners.add(handler)
  connect()
  return () => {
    listeners.delete(handler)
    stopIfIdle()
  }
}

export function subscribeComments(handler: CommentHandler) {
  commentListeners.add(handler)
  connect()
  return () => {
    commentListeners.delete(handler)
    stopIfIdle()
  }
}

function stopIfIdle() {
  if (listeners.size > 0 || commentListeners.size > 0) return
  window.clearTimeout(retry)
  const current = socket
  socket = null
  current?.close()
}

export function joinPresence(username: string) {
  joinedName = username.trim().slice(0, 32)
  sendJoin()
}

function sendJoin() {
  if (!joinedName || socket?.readyState !== WebSocket.OPEN) return
  socket.send(JSON.stringify({ event: 'presence.join', data: { username: joinedName } }))
}

function connect() {
  if (socket && socket.readyState !== WebSocket.CLOSED) return

  const current = new WebSocket(WS_URL)
  socket = current

  current.addEventListener('open', () => {
    if (socket === current) sendJoin()
  })

  current.addEventListener('message', (message) => {
    if (socket !== current) return
    const payload = readMessage(message.data)
    if (!payload) return
    if (payload.event === 'presence.updated') {
      const presence = {
        count: payload.data?.count ?? 0,
        sessions: payload.data?.sessions ?? [],
      }
      for (const listener of listeners) listener(presence)
      return
    }
    if (payload.event === 'comment.created') {
      for (const listener of commentListeners) listener()
    }
  })

  current.addEventListener('close', () => {
    if (socket !== current) return
    socket = null
    if (listeners.size === 0 && commentListeners.size === 0) return
    retry = window.setTimeout(connect, 2000)
  })
}

function readMessage(data: unknown): {
  event?: string
  data?: { count?: number; sessions?: PresenceSession[] }
} | null {
  try {
    return JSON.parse(String(data)) as {
      event?: string
      data?: { count?: number; sessions?: PresenceSession[] }
    }
  } catch {
    return null
  }
}
