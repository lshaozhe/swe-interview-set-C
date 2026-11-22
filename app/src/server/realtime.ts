import type { Server as HttpServer } from 'node:http'
import { Server } from 'socket.io'

let io: Server | null = null

// Who is looking at which board (shown as avatars in the UI).
export const presence = new Map<number, Set<string>>()

export function attachRealtime(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: { origin: true, credentials: true },
    pingInterval: 120_000,
    pingTimeout: 60_000
  })

  io.on('connection', socket => {
    socket.on('join', (boardId: number) => {
      socket.join(`board:${boardId}`)
    })

    socket.on('presence', ({ boardId, name }: { boardId: number; name: string }) => {
      const set = presence.get(boardId) ?? new Set<string>()
      set.add(name)
      presence.set(boardId, set)
      io!.to(`board:${boardId}`).emit('presence', [...set])
    })
  })

  return io
}

export function getIo(): Server {
  if (!io) throw new Error('Realtime not attached')
  return io
}
