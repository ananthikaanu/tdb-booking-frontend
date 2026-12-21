import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Route, Routes } from 'react-router-dom'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import { BookingPage } from './pages/BookingPage'
import { MyBookingsPage } from './pages/MyBookingsPage'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 focus-visible:outline-none ${
    isActive ? 'font-semibold underline' : 'text-blue-700 hover:underline'
  }`

function App() {
  const { t } = useTranslation()
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 }, mutations: { retry: false } } }))

  return (
    <QueryClientProvider client={queryClient}>
      <div className="mx-auto grid max-w-3xl gap-6 p-6">
        <header className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold">{t('app.title')}</h1>
            <LanguageSwitcher />
          </div>
          <nav aria-label={t('nav.label')} className="flex gap-4">
            <NavLink to="/" end className={navClass}>
              {t('nav.book')}
            </NavLink>
            <NavLink to="/bookings" className={navClass}>
              {t('nav.myBookings')}
            </NavLink>
          </nav>
        </header>
        <main>
          <Routes>
            <Route path="/" element={<BookingPage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
          </Routes>
        </main>
      </div>
    </QueryClientProvider>
  )
}

export default App
