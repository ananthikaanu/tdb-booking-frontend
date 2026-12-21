import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { BookingPage } from './pages/BookingPage'

function App() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 }, mutations: { retry: false } } }))

  return (
    <QueryClientProvider client={queryClient}>
      <main className="mx-auto grid max-w-3xl gap-6 p-6">
        <h1 className="text-2xl font-semibold">TDB Darshan Booking</h1>
        <BookingPage />
      </main>
    </QueryClientProvider>
  )
}

export default App
