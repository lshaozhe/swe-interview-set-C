// INTERVIEWER-ANNOTATION-START
// [SA-07 · T2 · quality] The realtime test waits with fixed sleeps: slow, and flaky on a busy machine.
//     Look near: await sleep(300)
// INTERVIEWER-ANNOTATION-END
import { io as connect, type Socket } from 'socket.io-client'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { freshDb, loggedInAgent, silenceLogs, sleep, startServer, stopServer } from './helpers'

let url: string
let ids: Awaited<ReturnType<typeof freshDb>>
const sockets: Socket[] = []

beforeAll(async () => {
  silenceLogs()
  ;({ url } = await startServer())
})

beforeEach(async () => {
  ids = await freshDb()
})

afterAll(async () => {
  sockets.forEach(s => s.close())
  await stopServer()
})

function client() {
  const s = connect(url, { transports: ['websocket'] })
  sockets.push(s)
  return s
}

describe('realtime', () => {
  it('tells people on a board when a card is created', async () => {
    const watcher = client()
    const received: any[] = []
    watcher.on('card:updated', card => received.push(card))
    watcher.emit('join', ids.sprintId)
    await sleep(200)

    const alice = await loggedInAgent('alice@coboard.test')
    const board = await alice.get(`/api/boards/${ids.sprintId}`)
    const card = board.body.cards[0]
    await alice.patch(`/api/cards/${card.id}`).send({ title: 'Renamed' })
    await sleep(300)

    expect(received).toHaveLength(1)
    expect(received[0].title).toBe('Renamed')
  })
})
