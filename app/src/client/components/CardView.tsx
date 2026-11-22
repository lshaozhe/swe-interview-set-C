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
