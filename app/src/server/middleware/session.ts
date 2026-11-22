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
