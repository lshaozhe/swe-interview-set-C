// INTERVIEWER-ANNOTATION-START
// [BE-01 · T1 · security] Update, move and delete card routes check that the user is logged in but never that they belong to the card's board (the routes that create a card or read a board do check).
//     Look near: cardsRouter.patch('/:id'
// [BE-08 · T2 · data-integrity] Card routes use raw request bodies with no validation (the board and auth routes use zod): a card can be moved into a column that belongs to another board, or given any field.
//     Look near: const { columnId, position } = req.body
// INTERVIEWER-ANNOTATION-END
import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import { deleteCard, moveCard, updateCard } from '../services/cardService'

export const cardsRouter = Router()

cardsRouter.use(requireAuth)

cardsRouter.patch('/:id', async (req, res) => {
  const card = await updateCard(Number(req.params.id), req.session.userId!, req.body)
  res.json(card)
})

cardsRouter.post('/:id/move', async (req, res) => {
  const { columnId, position } = req.body
  const card = await moveCard(Number(req.params.id), req.session.userId!, columnId, position)
  res.json(card)
})

cardsRouter.delete('/:id', async (req, res) => {
  await deleteCard(Number(req.params.id), req.session.userId!)
  res.status(204).end()
})
