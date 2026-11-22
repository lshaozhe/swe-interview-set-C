// INTERVIEWER-ANNOTATION-START
// [BE-06 · T2 · security] The session id is not regenerated on login, so a session id an attacker planted before login becomes authenticated afterwards (session fixation).
//     Look near: req.session.userId = user.id
// INTERVIEWER-ANNOTATION-END
import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { Router } from 'express'
import { loginSchema, registerSchema } from '../../shared/schemas'
import { db } from '../db/client'
import { users } from '../db/schema'
import { HttpError } from '../lib/httpError'

export const authRouter = Router()

authRouter.post('/register', async (req, res) => {
  const { email, name, password } = registerSchema.parse(req.body)

  const existing = await db.select().from(users).where(eq(users.email, email))
  if (existing.length > 0) throw new HttpError(409, 'Email already registered')

  const [user] = await db
    .insert(users)
    .values({ email, name, passwordHash: await bcrypt.hash(password, 12) })
    .returning()

  req.session.userId = user.id
  res.status(201).json({ id: user.id, email: user.email, name: user.name })
})

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body)

  const [user] = await db.select().from(users).where(eq(users.email, email))
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false
  if (!user || !ok) throw new HttpError(401, 'Invalid credentials')

  req.session.userId = user.id
  res.json({ id: user.id, email: user.email, name: user.name })
})

authRouter.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }))
})

authRouter.get('/me', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' })
  const [user] = await db.select().from(users).where(eq(users.id, req.session.userId))
  res.json({ id: user.id, email: user.email, name: user.name })
})
