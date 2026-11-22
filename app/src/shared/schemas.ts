import { z } from 'zod'

export const registerSchema = z.object({
  email: z.email(),
  name: z.string().min(1).max(80),
  password: z.string().min(8)
})

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1)
})

export interface User {
  id: number
  email: string
  name: string
}

export interface Board {
  id: number
  title: string
}

export interface Column {
  id: number
  boardId: number
  title: string
  position: number
}

export interface Card {
  id: number
  boardId: number
  columnId: number
  title: string
  body: string
  position: number
  assigneeId: number | null
  updatedAt: string
}

export interface BoardDetail {
  board: Board
  columns: Column[]
  cards: Card[]
}
