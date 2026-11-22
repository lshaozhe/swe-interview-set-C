import { eq, ilike, or } from 'drizzle-orm'
import { Router } from 'express'
import { db } from '../db/client'
import { boards, cards } from '../db/schema'
import { requireAuth } from '../middleware/auth'

export const searchRouter = Router()

searchRouter.get('/', requireAuth, async (req, res) => {
  const q = String(req.query.q ?? '')
  const rows = await db
    .select({ id: cards.id, title: cards.title, body: cards.body, boardId: cards.boardId, boardTitle: boards.title })
    .from(cards)
    .innerJoin(boards, eq(boards.id, cards.boardId))
    .where(or(ilike(cards.title, `%${q}%`), ilike(cards.body, `%${q}%`)))
  res.json(rows)
})
