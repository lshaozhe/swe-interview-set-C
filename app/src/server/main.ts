import { config } from './config'
import { initDb } from './db/client'
import { seedDemo, seedLargeBoard } from './db/seed'
import { createHttpServer } from './index'

await initDb()
const { aliceId } = await seedDemo()
await seedLargeBoard(aliceId)

createHttpServer().httpServer.listen(config.port, () => {
  console.log(`CoBoard API listening on http://localhost:${config.port}`)
})
