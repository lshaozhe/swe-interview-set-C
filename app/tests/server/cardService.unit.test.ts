// INTERVIEWER-ANNOTATION-START
// [SA-08 · T2 · quality] The service test replaces the socket server with a mock and asserts on the call, so it passes whether or not any client would actually receive the event.
//     Look near: toHaveBeenCalledWith('card:created'
// INTERVIEWER-ANNOTATION-END
import { beforeEach, describe, expect, it, vi } from 'vitest'

const emit = vi.hoisted(() => vi.fn())
vi.mock('../../src/server/realtime', async importOriginal => ({
  ...(await importOriginal<typeof import('../../src/server/realtime')>()),
  getIo: () => ({ emit, to: () => ({ emit }) })
}))

import { createCard } from '../../src/server/services/cardService'
import { freshDb, silenceLogs } from './helpers'

let ids: Awaited<ReturnType<typeof freshDb>>

beforeEach(async () => {
  silenceLogs()
  emit.mockClear()
  ids = await freshDb()
})

describe('createCard', () => {
  it('broadcasts card:created', async () => {
    await createCard(ids.sprintId, ids.sprintColumnIds[0], ids.aliceId, { title: 'Ship it' })
    expect(emit).toHaveBeenCalledTimes(1)
    expect(emit).toHaveBeenCalledWith('card:created', expect.objectContaining({ title: 'Ship it' }))
  })

  it('puts the card after the existing ones', async () => {
    const card = await createCard(ids.sprintId, ids.sprintColumnIds[0], ids.aliceId, { title: 'Last' })
    expect(card.position).toBe(2)
  })
})
