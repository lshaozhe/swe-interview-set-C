import { Link, Route, Routes } from 'react-router-dom'
import { BoardListPage } from './pages/BoardListPage'
import { BoardPage } from './pages/BoardPage'
import { LoginPage } from './pages/LoginPage'
import { SearchPage } from './pages/SearchPage'

export default function App() {
  return (
    <>
      <nav>
        <Link to="/">Boards</Link>
        <Link to="/search">Search</Link>
        <Link to="/login">Log in</Link>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<BoardListPage />} />
          <Route path="/boards/:id" element={<BoardPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </main>
    </>
  )
}
