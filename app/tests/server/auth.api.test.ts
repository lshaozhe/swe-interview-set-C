import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { app, freshDb, silenceLogs } from './helpers'

beforeEach(async () => {
  silenceLogs()
  await freshDb()
})

describe('auth', () => {
  it('rejects an invalid registration', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'not-an-email', name: '', password: 'short' })
    expect(res.status).toBe(400)
  })

  it('registers, logs the user in and remembers them', async () => {
    const agent = request.agent(app)
    const created = await agent.post('/api/auth/register').send({ email: 'dave@coboard.test', name: 'Dave', password: 'password123' })
    expect(created.status).toBe(201)

    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(200)
    expect(me.body.email).toBe('dave@coboard.test')
  })

  it('does not log in with a wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'alice@coboard.test', password: 'wrong-password' })
    expect(res.status).toBe(401)
  })

  it('requires a session for /me', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
  })

  it('logs out', async () => {
    const agent = request.agent(app)
    await agent.post('/api/auth/login').send({ email: 'alice@coboard.test', password: 'password123' })
    await agent.post('/api/auth/logout')
    expect((await agent.get('/api/auth/me')).status).toBe(401)
  })
})
