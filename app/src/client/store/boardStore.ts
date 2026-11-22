import { create } from 'zustand'
import type { Card, Column } from '../../shared/schemas'

interface BoardState {
  columns: Column[]
  cards: Record<number, Card>
  loadBoard: (board: { columns: Column[]; cards: Card[] }) => void
  moveCardOptimistic: (cardId: number, columnId: number, position: number) => void
  applyServerCard: (card: Card) => void
  removeCard: (cardId: number) => void
}

export const useBoardStore = create<BoardState>(set => ({
  columns: [],
  cards: {},

  loadBoard: board =>
    set({
      columns: board.columns,
      cards: Object.fromEntries(board.cards.map(c => [c.id, c]))
    }),

  moveCardOptimistic: (cardId, columnId, position) =>
    set(state => ({
      cards: { ...state.cards, [cardId]: { ...state.cards[cardId], columnId, position } }
    })),

  applyServerCard: card => set(state => ({ cards: { ...state.cards, [card.id]: card } })),

  removeCard: cardId =>
    set(state => {
      const { [cardId]: _removed, ...rest } = state.cards
      return { cards: rest }
    })
}))
