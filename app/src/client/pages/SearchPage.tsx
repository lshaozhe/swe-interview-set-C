// INTERVIEWER-ANNOTATION-START
// [FE-03 · T1 · correctness] Search term is not URL-encoded, fires on every keystroke, and the page has no loading, empty or error state.
//     Look near: `/search?q=${q}`
// INTERVIEWER-ANNOTATION-END
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'

interface Result {
  id: number
  title: string
  boardId: number
  boardTitle: string
}

export function SearchPage() {
  const [q, setQ] = useState('')
  const { data } = useQuery({ queryKey: ['search', q], queryFn: () => api<Result[]>(`/search?q=${q}`) })

  return (
    <div>
      <h2>Search cards</h2>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search…" />
      <ul>
        {data?.map(r => (
          <li key={r.id}>
            <Link to={`/boards/${r.boardId}`}>{r.title}</Link> <small>in {r.boardTitle}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
