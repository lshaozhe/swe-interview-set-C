// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CardView } from '../../src/client/components/CardView'
import type { Card } from '../../src/shared/schemas'

const card: Card = {
  id: 1,
  boardId: 1,
  columnId: 1,
  title: 'Design login page',
  body: 'Use **magic links**',
  position: 0,
  assigneeId: null,
  updatedAt: '2026-11-22T00:00:00.000Z'
}

afterEach(cleanup)

describe('CardView', () => {
  it('shows the title and renders markdown in the body', () => {
    render(<CardView card={card} onOpen={() => {}} onDropOn={() => {}} />)

    expect(screen.getByText('Design login page')).toBeInTheDocument()
    expect(screen.getByText('magic links').tagName).toBe('STRONG')
  })

  it('opens the card when clicked', async () => {
    const onOpen = vi.fn()
    render(<CardView card={card} onOpen={onOpen} onDropOn={() => {}} />)

    await userEvent.click(screen.getByText('Design login page'))
    expect(onOpen).toHaveBeenCalledWith(card)
  })
})
