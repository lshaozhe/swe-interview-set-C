// INTERVIEWER-ANNOTATION-START
// [BE-05 · T2 · performance] Activity feed returns every row ever written for the board in one response; search and board loads are also unbounded.
//     Look near: .orderBy(desc(activity.createdAt))
// [SA-04 · T2 · security] Authorisation is a hand-written check repeated per route (with different status codes), and board roles (owner/member) are stored but never used.
//     Look near: if (!(await isMember(boardId, req.session.userId!))) throw new HttpError(403
// INTERVIEWER-ANNOTATION-END
import { desc, eq } from 'drizzle-orm'
import { Router } from 'express'
import { z } from 'zod'
import { db } from '../db/client'
import { activity, boardMembers, boards, cards, columns } from '../db/schema'
import { HttpError } from '../lib/httpError'
import { requireAuth } from '../middleware/auth'
import { createCard, isMember } from '../services/cardService'

export const boardsRouter = Router()

boardsRouter.use(requireAuth)

boardsRouter.get('/', async (req, res) => {
  const rows = await db
    .select({ id: boards.id, title: boards.title })
    .from(boards)
    .innerJoin(boardMembers, eq(boardMembers.boardId, boards.id))
    .where(eq(boardMembers.userId, req.session.userId!))
  res.json(rows)
})

boardsRouter.post('/', async (req, res) => {
  const { title } = z.object({ title: z.string().min(1).max(120) }).parse(req.body)
  const [board] = await db.insert(boards).values({ title }).returning()
  await db.insert(boardMembers).values({ boardId: board.id, userId: req.session.userId!, role: 'owner' })
  await db.insert(columns).values(['To do', 'Doing', 'Done'].map((t, i) => ({ boardId: board.id, title: t, position: i })))
  res.status(201).json(board)
})

boardsRouter.get('/:id', async (req, res) => {
  const boardId = Number(req.params.id)
  if (!(await isMember(boardId, req.session.userId!))) throw new HttpError(404, 'Board not found')

  const [board] = await db.select().from(boards).where(eq(boards.id, boardId))
  const cols = await db.select().from(columns).where(eq(columns.boardId, boardId)).orderBy(columns.position)
  const allCards = await db.select().from(cards).where(eq(cards.boardId, boardId))
  res.json({ board, columns: cols, cards: allCards })
})

boardsRouter.post('/:id/cards', async (req, res) => {
  const boardId = Number(req.params.id)
  if (!(await isMember(boardId, req.session.userId!))) throw new HttpError(403, 'Not a member of this board')

  const input = z
    .object({ columnId: z.number().int(), title: z.string().min(1).max(200), body: z.string().max(10_000).optional() })
    .parse(req.body)

  const card = await createCard(boardId, input.columnId, req.session.userId!, input)
  res.status(201).json(card)
})

boardsRouter.get('/:id/activity', async (req, res) => {
  const boardId = Number(req.params.id)
  if (!(await isMember(boardId, req.session.userId!))) throw new HttpError(404, 'Board not found')

  const rows = await db.select().from(activity).where(eq(activity.boardId, boardId)).orderBy(desc(activity.createdAt))
  res.json(rows)
})
