// INTERVIEWER-ANNOTATION-START
// [FE-11 · T2 · correctness] The editor sends the whole card, including fields the user never touched, built from a stale copy.
//     Look near: body: JSON.stringify({ ...card, title, body })
// INTERVIEWER-ANNOTATION-END
import { useState } from 'react'
import type { Card } from '../../shared/schemas'
import { api } from '../api'
import { useBoardStore } from '../store/boardStore'

export function CardEditor({ card, onClose }: { card: Card; onClose: () => void }) {
  const [title, setTitle] = useState(card.title)
  const [body, setBody] = useState(card.body)
  const applyServerCard = useBoardStore(s => s.applyServerCard)

  async function save() {
    const updated = await api<Card>(`/cards/${card.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...card, title, body })
    })
    applyServerCard(updated)
    onClose()
  }

  return (
    <div className="editor">
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" />
      <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Markdown supported" rows={6} />
      <button onClick={save}>Save</button>
      <button onClick={onClose}>Cancel</button>
    </div>
  )
}
