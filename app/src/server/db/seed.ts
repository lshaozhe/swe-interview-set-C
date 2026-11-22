import bcrypt from 'bcryptjs'
import { db } from './client'
import { boardMembers, boards, cards, columns, users } from './schema'

export async function seedDemo() {
  const passwordHash = bcrypt.hashSync('password123', 4)
  const [alice, bob, carol] = await db
    .insert(users)
    .values([
      { email: 'alice@coboard.test', name: 'Alice', passwordHash },
      { email: 'bob@coboard.test', name: 'Bob', passwordHash },
      { email: 'carol@coboard.test', name: 'Carol', passwordHash }
    ])
    .returning()

  const [sprint, personal] = await db.insert(boards).values([{ title: 'Sprint 42' }, { title: 'Alice: private notes' }]).returning()

  await db.insert(boardMembers).values([
    { boardId: sprint.id, userId: alice.id, role: 'owner' },
    { boardId: sprint.id, userId: bob.id, role: 'member' },
    { boardId: personal.id, userId: alice.id, role: 'owner' }
  ])

  const sprintCols = await db
    .insert(columns)
    .values([
      { boardId: sprint.id, title: 'To do', position: 0 },
      { boardId: sprint.id, title: 'Doing', position: 1 },
      { boardId: sprint.id, title: 'Done', position: 2 }
    ])
    .returning()
  const [notesCol] = await db.insert(columns).values([{ boardId: personal.id, title: 'Notes', position: 0 }]).returning()

  await db.insert(cards).values([
    { boardId: sprint.id, columnId: sprintCols[0].id, title: 'Design login page', body: 'Use **magic links**', position: 0, assigneeId: bob.id },
    { boardId: sprint.id, columnId: sprintCols[0].id, title: 'Set up CI', body: '', position: 1, assigneeId: null },
    { boardId: sprint.id, columnId: sprintCols[1].id, title: 'Write API docs', body: 'See the *OpenAPI* draft', position: 0, assigneeId: alice.id },
    { boardId: sprint.id, columnId: sprintCols[2].id, title: 'Kick-off', body: '', position: 0, assigneeId: null },
    { boardId: personal.id, columnId: notesCol.id, title: 'Salary review notes', body: 'Ask for a raise in January', position: 0, assigneeId: alice.id }
  ])

  return {
    aliceId: alice.id,
    bobId: bob.id,
    carolId: carol.id,
    sprintId: sprint.id,
    personalId: personal.id,
    sprintColumnIds: sprintCols.map(c => c.id),
    notesColumnId: notesCol.id
  }
}

// A busy board for trying out performance: 4 columns x 100 cards.
export async function seedLargeBoard(ownerId: number) {
  const [board] = await db.insert(boards).values([{ title: 'Backlog (large)' }]).returning()
  await db.insert(boardMembers).values([{ boardId: board.id, userId: ownerId, role: 'owner' }])
  const cols = await db
    .insert(columns)
    .values(['Ideas', 'Triage', 'Ready', 'Parked'].map((title, i) => ({ boardId: board.id, title, position: i })))
    .returning()
  const rows = cols.flatMap(col =>
    Array.from({ length: 100 }, (_, i) => ({
      boardId: board.id,
      columnId: col.id,
      title: `${col.title} item ${i + 1}`,
      body: `Notes for **${col.title}** item ${i + 1}`,
      position: i
    }))
  )
  await db.insert(cards).values(rows)
}
