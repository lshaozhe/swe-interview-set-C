// INTERVIEWER-ANNOTATION-START
// [BE-03 · T1 · security] Socket connections are never authenticated and 'join' does no membership check: anyone can subscribe to any board's events.
//     Look near: socket.join(`board:${boardId}`)
// [SA-06 · T3 · reliability] Presence is in process memory (so are sessions and socket rooms): with more than one instance, users see different presence and events only reach clients on the same instance. Presence is also never cleaned up on disconnect.
//     Look near: export const presence = new Map<number, Set<string>>()
// INTERVIEWER-ANNOTATION-END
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
