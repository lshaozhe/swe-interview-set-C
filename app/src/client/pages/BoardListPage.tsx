import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { Board } from '../../shared/schemas'
import { api } from '../api'

export function BoardListPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['boards'], queryFn: () => api<Board[]>('/boards') })

  if (isPending) return <p>Loading…</p>
  if (error) return <p role="alert">Could not load boards.</p>

  return (
    <div>
      <h2>Your boards</h2>
      <ul>
        {data.map(b => (
          <li key={b.id}>
            <Link to={`/boards/${b.id}`}>{b.title}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
