import { useQuery } from '@tanstack/react-query'
import type { BoardDetail } from '../../shared/schemas'
import { api } from '../api'

export function useBoardQuery(boardId: number) {
  return useQuery({
    queryKey: ['board', boardId],
    queryFn: () => api<BoardDetail>(`/boards/${boardId}`)
  })
}
