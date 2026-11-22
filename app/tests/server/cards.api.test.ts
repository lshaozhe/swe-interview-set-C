// INTERVIEWER-ANNOTATION-START
// [SA-09 · T3 · quality] Only one route has a non-member test; there are no authorisation tests for edit/move/delete/search/sockets, no client test for rollback or reconnect, and no end-to-end test of two users editing.
//     Look near: it('does not let a non-member add a card'
// INTERVIEWER-ANNOTATION-END
import { beforeEach, describe, expect, it } from 'vitest'
import { freshDb, loggedInAgent, silenceLogs } from './helpers'

let ids: Awaited<ReturnType<typeof freshDb>>

beforeEach(async () => {
  silenceLogs()
  ids = await freshDb()
})

describe('boards', () => {
  it("shows a member their board with its columns and cards", async () => {
    const bob = await loggedInAgent('bob@coboard.test')
    const res = await bob.get(`/api/boards/${ids.sprintId}`)
    expect(res.status).toBe(200)
    expect(res.body.columns.map((c: any) => c.title)).toEqual(['To do', 'Doing', 'Done'])
    expect(res.body.cards).toHaveLength(4)
  })

  it('hides a board from people who are not members', async () => {
    const bob = await loggedInAgent('bob@coboard.test')
    const res = await bob.get(`/api/boards/${ids.personalId}`)
    expect(res.status).toBe(404)
  })

  it('lists only my boards', async () => {
    const bob = await loggedInAgent('bob@coboard.test')
    const res = await bob.get('/api/boards')
    expect(res.body.map((b: any) => b.title)).toEqual(['Sprint 42'])
  })
})

describe('cards', () => {
  it('appends a new card to the end of a column', async () => {
    const bob = await loggedInAgent('bob@coboard.test')
    const res = await bob.post(`/api/boards/${ids.sprintId}/cards`).send({ columnId: ids.sprintColumnIds[0], title: 'Write tests' })
    expect(res.status).toBe(201)
    expect(res.body.position).toBe(2)
  })

  it('does not let a non-member add a card', async () => {
    const carol = await loggedInAgent('carol@coboard.test')
    const res = await carol.post(`/api/boards/${ids.sprintId}/cards`).send({ columnId: ids.sprintColumnIds[0], title: 'Sneaky' })
    expect(res.status).toBe(403)
  })

  it('moves a card to the top of its column', async () => {
    const alice = await loggedInAgent('alice@coboard.test')
    const board = await alice.get(`/api/boards/${ids.sprintId}`)
    const setUpCi = board.body.cards.find((c: any) => c.title === 'Set up CI')

    await alice.post(`/api/cards/${setUpCi.id}/move`).send({ columnId: ids.sprintColumnIds[0], position: 0 })

    const after = await alice.get(`/api/boards/${ids.sprintId}`)
    const todo = after.body.cards
      .filter((c: any) => c.columnId === ids.sprintColumnIds[0])
      .sort((a: any, b: any) => a.position - b.position)
      .map((c: any) => c.title)
    expect(todo).toEqual(['Set up CI', 'Design login page'])
  })
})

