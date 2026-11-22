// INTERVIEWER-ANNOTATION-START
// [FE-04 · T2 · correctness] Listeners are added in an effect and never removed, and the effect never leaves the room: each visit to a board stacks another set of handlers on the shared socket.
//     Look near: socket.on('card:created', applyServerCard)
// [FE-10 · T3 · reliability] Join is emitted once. After a network drop the connection gets a new server-side socket with no rooms, so the client silently stops receiving events, and anything missed is never fetched.
//     Look near: socket.emit('join', boardId)
// [SA-03 · T2 · maintainability] Event names and payloads are magic strings on both sides with no shared types; the server emits different shapes ('card:deleted' sends only an id) and nothing checks them.
//     Look near: socket.on('card:moved', applyServerCard)
// INTERVIEWER-ANNOTATION-END
import { useEffect } from 'react'
import { io } from 'socket.io-client'
import { useBoardStore } from '../store/boardStore'

const socket = io(import.meta.env.VITE_API_URL ?? '/', { withCredentials: true })

export function useBoardSocket(boardId: number) {
  const applyServerCard = useBoardStore(s => s.applyServerCard)
  const removeCard = useBoardStore(s => s.removeCard)

  useEffect(() => {
    socket.emit('join', boardId)
    socket.on('card:created', applyServerCard)
    socket.on('card:updated', applyServerCard)
    socket.on('card:moved', applyServerCard)
    socket.on('card:deleted', ({ id }: { id: number }) => removeCard(id))
  }, [boardId])
}
