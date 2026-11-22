import { io as connect, type Socket } from 'socket.io-client'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { pg } from '../../app/src/server/db/client'
import { moveCard } from '../../app/src/server/services/cardService'
import { renderMarkdown } from '../../app/src/client/lib/markdown'
import { app, freshDb, loggedInAgent, silenceLogs, sleep, startServer, stopServer } from '../../app/tests/server/helpers'

let ids: Awaited<ReturnType<typeof freshDb>>
let url: string
const sockets: Socket[] = []

beforeAll(async () => {
  silenceLogs()
  ;({ url } = await startServer())
})
afterAll(async () => {
  sockets.forEach(s => s.close())
  await stopServer()
})
beforeEach(async () => {
  vi.restoreAllMocks()
  silenceLogs()
  ids = await freshDb()
})

const watcher = () => {
  const s = connect(url, { transports: ['websocket'] })
  sockets.push(s)
  return s
}
const sprintCards = async (agent: Awaited<ReturnType<typeof loggedInAgent>>) =>
  (await agent.get(`/api/boards/${ids.sprintId}`)).body.cards as any[]

describe('proofs: CoBoard', () => {
  it('FE-01 markdown is rendered without sanitising (stored XSS)', () => {
    const html = renderMarkdown('hello <img src=x onerror="alert(document.cookie)">')
    expect(html).toContain('onerror')
  })

  it('BE-01 any logged-in user can edit, move and delete cards on boards they are not in (IDOR)', async () => {
    const alice = await loggedInAgent('alice@coboard.test')
    const target = (await sprintCards(alice))[0]
    const carol = await loggedInAgent('carol@coboard.test') // not a member of Sprint 42

    const edit = await carol.patch(`/api/cards/${target.id}`).send({ title: 'Hacked by Carol' })
    const del = await carol.delete(`/api/cards/${target.id}`)

    expect(edit.status).toBe(200)
    expect(edit.body.title).toBe('Hacked by Carol')
    expect(del.status).toBe(204)
  })

  it('BE-02 search returns cards from boards the user cannot open', async () => {
    const bob = await loggedInAgent('bob@coboard.test') // not a member of Alice's private board
    const res = await bob.get('/api/search?q=salary')
    expect(res.body.map((r: any) => r.title)).toContain('Salary review notes')
    expect(res.body[0].body).toContain('raise')
  })

  it('BE-03 anyone can join any board room without logging in', async () => {
    const stranger = watcher() // no cookie, no session
    const heard: any[] = []
    stranger.on('card:updated', c => heard.push(c))
    stranger.emit('join', ids.personalId)
    await sleep(200)

    const alice = await loggedInAgent('alice@coboard.test')
    const board = await alice.get(`/api/boards/${ids.personalId}`)
    await alice.patch(`/api/cards/${board.body.cards[0].id}`).send({ body: 'Private update' })
    await sleep(300)

    expect(heard.map(c => c.body)).toEqual(['Private update'])
  })

  it('BE-04 card:created is broadcast to every connected client, whatever board they are on', async () => {
    const bystander = watcher() // joined nothing
    const heard: any[] = []
    bystander.on('card:created', c => heard.push(c))
    await sleep(200)

    const alice = await loggedInAgent('alice@coboard.test')
    await alice.post(`/api/boards/${ids.personalId}/cards`).send({ columnId: ids.notesColumnId, title: 'Quarterly goals' })
    await sleep(300)

    expect(heard.map(c => c.title)).toEqual(['Quarterly goals'])
  })

  it('BE-06 a session id issued before login becomes authenticated after login (session fixation)', async () => {
    const first = await request(app).get('/api/auth/me')
    const cookie = (first.headers['set-cookie'] as unknown as string[])[0].split(';')[0]

    await request(app).post('/api/auth/login').set('Cookie', cookie).send({ email: 'alice@coboard.test', password: 'password123' })
    const me = await request(app).get('/api/auth/me').set('Cookie', cookie)

    expect(me.status).toBe(200)
    expect(me.body.email).toBe('alice@coboard.test')
  })

  it('BE-07 moving a card issues one UPDATE per card below it, outside a transaction', async () => {
    const alice = await loggedInAgent('alice@coboard.test')
    const col = ids.sprintColumnIds[0]
    for (let i = 0; i < 30; i++) {
      await alice.post(`/api/boards/${ids.sprintId}/cards`).send({ columnId: col, title: `Filler ${i}` })
    }
    const mover = (await sprintCards(alice)).find(c => c.title === 'Write API docs')

    const spy = vi.spyOn(pg, 'query')
    await alice.post(`/api/cards/${mover.id}/move`).send({ columnId: col, position: 0 })
    const updates = spy.mock.calls.filter(c => String(c[0]).trimStart().toLowerCase().startsWith('update')).length
    const hasTx = spy.mock.calls.some(c => /^\s*(begin|start transaction)/i.test(String(c[0])))

    expect(updates).toBeGreaterThanOrEqual(30)
    expect(hasTx).toBe(false)
  })

  it('BE-08 a card can be moved into a column that belongs to a different board', async () => {
    const alice = await loggedInAgent('alice@coboard.test')
    const card = (await sprintCards(alice))[0]

    const res = await alice.post(`/api/cards/${card.id}/move`).send({ columnId: ids.notesColumnId, position: 0 })

    expect(res.status).toBe(200)
    expect(res.body.boardId).toBe(ids.sprintId)
    expect(res.body.columnId).toBe(ids.notesColumnId) // card says board A, column belongs to board B
  })

  it('BE-09 last write wins: a stale full-card save silently reverts someone else\'s edit', async () => {
    const alice = await loggedInAgent('alice@coboard.test')
    const bob = await loggedInAgent('bob@coboard.test')
    const original = (await sprintCards(alice)).find(c => c.title === 'Design login page')

    await alice.patch(`/api/cards/${original.id}`).send({ ...original, title: 'Design login and signup' })
    await bob.patch(`/api/cards/${original.id}`).send({ ...original, body: 'Use passkeys' }) // Bob's copy is stale

    const final = (await sprintCards(alice)).find(c => c.id === original.id)
    expect(final.body).toBe('Use passkeys')
    expect(final.title).toBe('Design login page') // Alice's rename is gone
  })

  it('DA-01 there are no secondary indexes on the hot lookup columns', async () => {
    const { rows } = await pg.query<{ indexname: string }>(`SELECT indexname FROM pg_indexes WHERE schemaname = 'public'`)
    expect(rows.map(r => r.indexname).sort()).toEqual(['activity_pkey', 'boards_pkey', 'cards_pkey', 'columns_pkey', 'users_email_key', 'users_pkey'])
  })

  it('DA-02 email is case-sensitive, so one person can register twice', async () => {
    const a = await request(app).post('/api/auth/register').send({ email: 'Dave@coboard.test', name: 'Dave', password: 'password123' })
    const b = await request(app).post('/api/auth/register').send({ email: 'dave@coboard.test', name: 'Dave', password: 'password123' })
    expect([a.status, b.status]).toEqual([201, 201])
  })

  it('DA-08 concurrent moves to the same spot leave duplicate positions (nothing prevents it)', async () => {
    const alice = await loggedInAgent('alice@coboard.test')
    const cards = await sprintCards(alice)
    const todo = ids.sprintColumnIds[0]
    const a = cards.find(c => c.title === 'Write API docs')
    const b = cards.find(c => c.title === 'Kick-off')

    await Promise.all([moveCard(a.id, ids.aliceId, todo, 0), moveCard(b.id, ids.aliceId, todo, 0)])

    const positions = (await sprintCards(alice)).filter(c => c.columnId === todo).map(c => c.position)
    expect(new Set(positions).size).toBeLessThan(positions.length)
  })

  it('DSO-01 every request, including its session cookie, is written to the logs', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    await loggedInAgent('alice@coboard.test')
    const agent = await loggedInAgent('alice@coboard.test')
    await agent.get('/api/boards')
    expect(JSON.stringify(log.mock.calls)).toContain('connect.sid=')
  })

  it('DSO-03 the session cookie is SameSite=None, not Secure, and lives for 14 days', async () => {
    const res = await request(app).get('/api/auth/me')
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0]
    expect(cookie).toMatch(/SameSite=None/i)
    expect(cookie).not.toMatch(/Secure/i)
    expect(cookie).toMatch(/Expires=/i)
  })

  it('DSO-04 any origin is allowed to make credentialed cross-site requests (CORS reflects the Origin)', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example')
    expect(res.headers['access-control-allow-origin']).toBe('https://evil.example')
    expect(res.headers['access-control-allow-credentials']).toBe('true')
  })
})
