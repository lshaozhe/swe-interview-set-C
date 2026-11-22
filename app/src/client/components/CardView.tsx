// INTERVIEWER-ANNOTATION-START
// [FE-01 · T1 · security] Card bodies are markdown rendered to HTML with no sanitiser and injected into the page (stored XSS in a shared, multi-user board).
//     Look near: dangerouslySetInnerHTML
// [FE-02 · T1 · a11y] Cards are clickable divs with no role, focus or keyboard handling; the editor's inputs have placeholders but no labels.
//     Look near: onClick={() => onOpen(card)}
// [FE-08 · T2 · a11y] Reordering is only possible with mouse drag and drop (HTML5 drag events): no keyboard or touch alternative.
//     Look near: draggable
// INTERVIEWER-ANNOTATION-END
import type { Card } from '../../shared/schemas'
import { renderMarkdown } from '../lib/markdown'

interface Props {
  card: Card
  onOpen: (card: Card) => void
  onDropOn: (cardId: number, card: Card) => void
}

export function CardView({ card, onOpen, onDropOn }: Props) {
  return (
    <div
      className="card"
      draggable
      onDragStart={e => e.dataTransfer.setData('cardId', String(card.id))}
      onDragOver={e => e.preventDefault()}
      onDrop={e => {
        e.stopPropagation()
        onDropOn(Number(e.dataTransfer.getData('cardId')), card)
      }}
      onClick={() => onOpen(card)}
    >
      <strong>{card.title}</strong>
      <div className="card-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(card.body) }} />
    </div>
  )
}
