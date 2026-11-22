import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull()
})

export const boards = pgTable('boards', {
  id: serial('id').primaryKey(),
  title: text('title').notNull()
})

export const boardMembers = pgTable('board_members', {
  boardId: integer('board_id').notNull().references(() => boards.id),
  userId: integer('user_id').notNull().references(() => users.id),
  role: text('role').notNull().default('member')
})

export const columns = pgTable('columns', {
  id: serial('id').primaryKey(),
  boardId: integer('board_id').notNull().references(() => boards.id),
  title: text('title').notNull(),
  position: integer('position').notNull()
})

export const cards = pgTable('cards', {
  id: serial('id').primaryKey(),
  boardId: integer('board_id').notNull().references(() => boards.id),
  columnId: integer('column_id').notNull().references(() => columns.id),
  title: text('title').notNull(),
  body: text('body').notNull().default(''),
  position: integer('position').notNull(),
  assigneeId: integer('assignee_id').references(() => users.id),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
})

export const activity = pgTable('activity', {
  id: serial('id').primaryKey(),
  boardId: integer('board_id').notNull().references(() => boards.id),
  userId: integer('user_id').notNull().references(() => users.id),
  kind: text('kind').notNull(),
  payload: text('payload').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow()
})
