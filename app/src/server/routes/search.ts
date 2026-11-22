// INTERVIEWER-ANNOTATION-START
// [BE-02 · T1 · security] Search runs across every card in the system and returns titles and bodies of cards on boards the user cannot open.
//     Look near: ilike(cards.title, `%${q}%`)
// [DA-04 · T2 · performance] Leading-wildcard ILIKE across title and body cannot use an ordinary index; every search is a sequential scan of all cards.
//     Look near: ilike(cards.body, `%${q}%`)
// INTERVIEWER-ANNOTATION-END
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
