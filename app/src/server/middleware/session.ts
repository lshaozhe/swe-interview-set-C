// INTERVIEWER-ANNOTATION-START
// [DSO-03 · T1 · security] Session cookie is SameSite=None, not Secure, lives 14 days, and (with saveUninitialized) is issued to anonymous visitors; sessions are held in the default in-memory store.
//     Look near: cookie: { sameSite: 'none', maxAge: 14 * 24 * 60 * 60 * 1000 }
// INTERVIEWER-ANNOTATION-END
import session from 'express-session'
import { config } from '../config'

declare module 'express-session' {
  interface SessionData {
    userId?: number
  }
}

export const sessionMiddleware = session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: true,
  cookie: { sameSite: 'none', maxAge: 14 * 24 * 60 * 60 * 1000 }
})
