// INTERVIEWER-ANNOTATION-START
// [FE-05 · T2 · performance] The whole store is subscribed to, so any card change anywhere re-renders the entire board.
//     Look near: const store = useBoardStore()
// [FE-06 · T2 · correctness] Optimistic move has no rollback and no error handling: if the request fails the card stays in the wrong place and an unhandled rejection is thrown.
//     Look near: store.moveCardOptimistic(cardId, columnId, position)
// [FE-07 · T2 · maintainability] Server data is cached by TanStack Query and then copied into Zustand by an effect: two sources of truth that can disagree (refetch on focus overwrites optimistic or socket state).
//     Look near: if (data) store.loadBoard(data)
// [FE-09 · T2 · performance] Every render recomputes and sorts card lists for every column; 400 cards are rendered unmemoised with no virtualisation.
//     Look near: .sort((a, b) => a.position - b.position)
// [SA-01 · T1 · maintainability] One component fetches data, owns socket wiring, performs optimistic updates, calls the API, sorts, and renders: hard to test and to change.
//     Look near: export function BoardPage()
// INTERVIEWER-ANNOTATION-END
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { Card } from '../../shared/schemas'
import { api } from '../api'
import { CardEditor } from '../components/CardEditor'
import { Column } from '../components/Column'
import { useBoardQuery } from '../hooks/useBoardQuery'
import { useBoardSocket } from '../hooks/useBoardSocket'
import { useBoardStore } from '../store/boardStore'

export function BoardPage() {
  const boardId = Number(useParams().id)
  const { data, isPending } = useBoardQuery(boardId)
  const store = useBoardStore()
  const [editing, setEditing] = useState<Card | null>(null)
  const [newTitle, setNewTitle] = useState('')

  useEffect(() => {
    if (data) store.loadBoard(data)
  }, [data])

  useBoardSocket(boardId)

  async function move(cardId: number, columnId: number, position: number) {
    store.moveCardOptimistic(cardId, columnId, position)
    await api(`/cards/${cardId}/move`, { method: 'POST', body: JSON.stringify({ columnId, position }) })
  }

  async function addCard(columnId: number) {
    await api(`/boards/${boardId}/cards`, { method: 'POST', body: JSON.stringify({ columnId, title: newTitle }) })
    setNewTitle('')
  }

  if (isPending) return <p>Loading…</p>

  return (
    <div>
      <h2>{data?.board.title}</h2>
      <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="New card title" />
      <div className="board">
        {store.columns.map(col => {
          const colCards = Object.values(store.cards)
            .filter(c => c.columnId === col.id)
            .sort((a, b) => a.position - b.position)
          return (
            <div key={col.id}>
              <Column column={col} cards={colCards} onOpen={setEditing} onMove={move} />
              <button onClick={() => addCard(col.id)}>+ Add</button>
            </div>
          )
        })}
      </div>
      {editing && <CardEditor card={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
