import { beforeEach, describe, expect, it } from 'vitest'
import { useBoardStore } from '../../src/client/store/boardStore'
import type { Card, Column } from '../../src/shared/schemas'

const columns: Column[] = [
  { id: 1, boardId: 1, title: 'To do', position: 0 },
  { id: 2, boardId: 1, title: 'Done', position: 1 }
]
const card = (id: number, columnId: number, position: number): Card => ({
  id,
  boardId: 1,
  columnId,
  title: `Card ${id}`,
  body: '',
  position,
  assigneeId: null,
  updatedAt: '2026-11-22T00:00:00.000Z'
})

beforeEach(() => {
  useBoardStore.getState().loadBoard({ columns, cards: [card(1, 1, 0), card(2, 1, 1)] })
})

describe('boardStore', () => {
  it('loads a board', () => {
    expect(Object.keys(useBoardStore.getState().cards)).toEqual(['1', '2'])
  })

  it('moves a card optimistically', () => {
    useBoardStore.getState().moveCardOptimistic(1, 2, 0)
    expect(useBoardStore.getState().cards[1].columnId).toBe(2)
  })

  it('replaces a card with the server version', () => {
    useBoardStore.getState().applyServerCard({ ...card(2, 1, 1), title: 'Renamed' })
    expect(useBoardStore.getState().cards[2].title).toBe('Renamed')
  })

  it('removes a card', () => {
    useBoardStore.getState().removeCard(1)
    expect(useBoardStore.getState().cards[1]).toBeUndefined()
  })
})
