// INTERVIEWER-ANNOTATION-START
// [DSO-01 · T1 · security] A debug line logs every request's cookie, so live session ids end up in the logs.
//     Look near: console.log(req.method, req.url, req.headers.cookie)
// [DSO-04 · T2 · security] CORS reflects any Origin and allows credentials, there is no CSRF token, and the cookie is SameSite=None: any website can make authenticated requests as a logged-in user.
//     Look near: cors({ origin: true, credentials: true })
// [DSO-05 · T2 · security] No rate limiting (login, card creation, socket events), no security headers, no request-size policy beyond the default.
//     Look near: app.use(express.json())
// INTERVIEWER-ANNOTATION-END
import cors from 'cors'
import express from 'express'
import { createServer } from 'node:http'
import { errorHandler } from './middleware/error'
import { sessionMiddleware } from './middleware/session'
import { attachRealtime } from './realtime'
import { authRouter } from './routes/auth'
import { boardsRouter } from './routes/boards'
import { cardsRouter } from './routes/cards'
import { searchRouter } from './routes/search'
import { db } from './db/client'
import { sql } from 'drizzle-orm'

export function createApp() {
  const app = express()
  app.use(cors({ origin: true, credentials: true }))
  app.use(express.json())
  app.use((req, _res, next) => {
    console.log(req.method, req.url, req.headers.cookie)
    next()
  })
  app.use(sessionMiddleware)

  app.get('/api/health', async (_req, res) => {
    await db.execute(sql`select 1`)
    res.json({ ok: true })
  })
  app.use('/api/auth', authRouter)
  app.use('/api/boards', boardsRouter)
  app.use('/api/cards', cardsRouter)
  app.use('/api/search', searchRouter)

  app.use(errorHandler)
  return app
}

export function createHttpServer() {
  const app = createApp()
  const httpServer = createServer(app)
  attachRealtime(httpServer)
  return { app, httpServer }
}
