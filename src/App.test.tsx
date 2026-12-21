import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the heading', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'TDB Darshan Booking' })).toBeInTheDocument()
  })

  it('navigates between Book and My bookings', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('link', { name: 'My bookings' }))
    expect(screen.getByRole('heading', { name: 'My bookings' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Book' }))
    expect(screen.queryByRole('heading', { name: 'My bookings' })).not.toBeInTheDocument()
  })
})
