import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { BookingPage } from './pages/BookingPage'
import { MyBookingsPage } from './pages/MyBookingsPage'

const navClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'font-semibold underline' : 'text-blue-700 hover:underline')

function App() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 }, mutations: { retry: false } } }))

  return (
    <QueryClientProvider client={queryClient}>
      <main className="mx-auto grid max-w-3xl gap-6 p-6">
        <h1 className="text-2xl font-semibold">TDB Darshan Booking</h1>
        <nav aria-label="Main" className="flex gap-4">
          <NavLink to="/" end className={navClass}>
            Book
          </NavLink>
          <NavLink to="/bookings" className={navClass}>
            My bookings
          </NavLink>
        </nav>
        <Routes>
          <Route path="/" element={<BookingPage />} />
          <Route path="/bookings" element={<MyBookingsPage />} />
        </Routes>
      </main>
    </QueryClientProvider>
  )
}

export default App
