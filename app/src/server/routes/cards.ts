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
