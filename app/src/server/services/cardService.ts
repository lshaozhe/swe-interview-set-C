import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db/client'
import { activity, boardMembers, cards } from '../db/schema'
import { HttpError } from '../lib/httpError'
import { getIo } from '../realtime'

export async function createCard(boardId: number, columnId: number, userId: number, input: { title: string; body?: string }) {
  const [{ max }] = await db
    .select({ max: sql<number>`coalesce(max(${cards.position}), -1)::int` })
    .from(cards)
    .where(eq(cards.columnId, columnId))

  const [card] = await db
    .insert(cards)
    .values({ boardId, columnId, title: input.title, body: input.body ?? '', position: max + 1 })
    .returning()

  await db.insert(activity).values({ boardId, userId, kind: 'card.created', payload: JSON.stringify(card) })
  getIo().emit('card:created', card)
  return card
}

export async function updateCard(
  id: number,
  userId: number,
  patch: { title?: string; body?: string; assigneeId?: number | null }
) {
  const [card] = await db
    .update(cards)
    .set({ title: patch.title, body: patch.body, assigneeId: patch.assigneeId, updatedAt: new Date() })
    .where(eq(cards.id, id))
    .returning()
  if (!card) throw new HttpError(404, 'Card not found')

  await db.insert(activity).values({ boardId: card.boardId, userId, kind: 'card.updated', payload: JSON.stringify(card) })
  getIo().to(`board:${card.boardId}`).emit('card:updated', card)
  return card
}

export async function moveCard(id: number, userId: number, toColumnId: number, toPosition: number) {
  const [card] = await db.select().from(cards).where(eq(cards.id, id))
  if (!card) throw new HttpError(404, 'Card not found')

  const siblings = await db.select().from(cards).where(eq(cards.columnId, toColumnId)).orderBy(cards.position)
  for (const s of siblings) {
    if (s.id !== id && s.position >= toPosition) {
      await db.update(cards).set({ position: s.position + 1 }).where(eq(cards.id, s.id))
    }
  }

  const [moved] = await db.update(cards).set({ columnId: toColumnId, position: toPosition }).where(eq(cards.id, id)).returning()

  await db.insert(activity).values({ boardId: card.boardId, userId, kind: 'card.moved', payload: JSON.stringify(moved) })
  getIo().to(`board:${card.boardId}`).emit('card:moved', moved)
  return moved
}

export async function deleteCard(id: number, userId: number) {
  const [card] = await db.delete(cards).where(eq(cards.id, id)).returning()
  if (!card) throw new HttpError(404, 'Card not found')
  await db.insert(activity).values({ boardId: card.boardId, userId, kind: 'card.deleted', payload: JSON.stringify({ id }) })
  getIo().to(`board:${card.boardId}`).emit('card:deleted', { id })
}

export async function isMember(boardId: number, userId: number): Promise<boolean> {
  const rows = await db
    .select()
    .from(boardMembers)
    .where(and(eq(boardMembers.boardId, boardId), eq(boardMembers.userId, userId)))
  return rows.length > 0
}
