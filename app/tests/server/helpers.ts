import type { AddressInfo } from 'node:net'
import request from 'supertest'
import { vi } from 'vitest'
import { initDb, resetDb } from '../../src/server/db/client'
import { seedDemo } from '../../src/server/db/seed'
import { createHttpServer } from '../../src/server/index'

export const { app, httpServer } = createHttpServer()

export function silenceLogs() {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
}

export async function freshDb() {
  await initDb()
  await resetDb()
  return seedDemo()
}

export async function startServer() {
  await new Promise<void>(resolve => httpServer.listen(0, resolve))
  const port = (httpServer.address() as AddressInfo).port
  return { port, url: `http://localhost:${port}` }
}

export async function stopServer() {
  httpServer.closeAllConnections?.()
  await new Promise<void>(resolve => httpServer.close(() => resolve()))
}

export async function loggedInAgent(email: string) {
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ email, password: 'password123' })
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status}`)
  return agent
}

export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
