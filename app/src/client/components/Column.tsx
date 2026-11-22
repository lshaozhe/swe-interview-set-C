import type { Card, Column as ColumnType } from '../../shared/schemas'
import { CardView } from './CardView'

interface Props {
  column: ColumnType
  cards: Card[]
  onOpen: (card: Card) => void
  onMove: (cardId: number, columnId: number, position: number) => void
}

export function Column({ column, cards, onOpen, onMove }: Props) {
  return (
    <section
      className="column"
      onDragOver={e => e.preventDefault()}
      onDrop={e => onMove(Number(e.dataTransfer.getData('cardId')), column.id, cards.length)}
    >
      <h3>
        {column.title} <small>({cards.length})</small>
      </h3>
      {cards.map(card => (
        <CardView key={card.id} card={card} onOpen={onOpen} onDropOn={(id, target) => onMove(id, column.id, target.position)} />
      ))}
    </section>
  )
}
