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
