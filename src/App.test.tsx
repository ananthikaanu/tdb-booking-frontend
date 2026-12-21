import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { configureApi, resetApi } from './api/mockApi'
import { formatIstDay, istDateOffset } from './api/time'
import App from './App'
import i18n, { LANGUAGE_STORAGE_KEY } from './i18n'

function renderApp(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  resetApi()
  configureApi({ failureRate: 0, responseLossRate: 0, minDelay: 0, maxDelay: 0 })
})

describe('App', () => {
  it('renders the heading', () => {
    renderApp()
    expect(screen.getByRole('heading', { name: 'TDB Darshan Booking' })).toBeInTheDocument()
  })

  it('navigates between Book and My bookings', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('link', { name: 'My bookings' }))
    expect(screen.getByRole('heading', { name: 'My bookings' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Book' }))
    expect(screen.queryByRole('heading', { name: 'My bookings' })).not.toBeInTheDocument()
  })

  it('books a slot using only the keyboard and announces and focuses the result', async () => {
    const user = userEvent.setup()
    renderApp()
    const temple = await screen.findByLabelText('Temple')
    await user.tab()
    expect(screen.getByRole('button', { name: 'English' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'മലയാളം' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Book' })).toHaveFocus()
    await user.tab()
    await user.tab()
    expect(temple).toHaveFocus()
    await user.selectOptions(temple, 'guruvayur')
    await user.tab()
    const date = screen.getByLabelText('Date')
    expect(date).toHaveFocus()
    await user.keyboard(istDateOffset(1))
    expect(date).toHaveValue(istDateOffset(1))
    const status = screen.getByRole('status')
    expect(status).toBeEmptyDOMElement()

    await screen.findByRole('button', { name: /10 of 50 left/ })
    await user.tab()
    expect(screen.getByRole('button', { name: /10 of 50 left/ })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: /10 of 50 left/ })).toHaveAttribute('aria-pressed', 'true')

    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()
    expect(screen.getByLabelText('Name')).toHaveFocus()
    await user.keyboard('Anu')
    await user.tab()
    await user.keyboard('9876543210')
    await user.tab()
    expect(screen.getByLabelText('Tickets')).toHaveFocus()
    await user.keyboard('{Backspace}3{Enter}')

    const message = await within(status).findByText(/Booked 3 tickets/)
    expect(message).toHaveFocus()
    expect(await screen.findByRole('button', { name: /7 of 50 left/ })).toBeInTheDocument()
  })

  it('has an accessible label for every form field', async () => {
    const user = userEvent.setup()
    renderApp(`/?temple=guruvayur&date=${istDateOffset(1)}`)
    expect(await screen.findByLabelText('Temple')).toHaveValue('guruvayur')
    expect(screen.getByLabelText('Date')).toHaveValue(istDateOffset(1))
    await user.click(await screen.findByRole('button', { name: /10 of 50 left/ }))
    expect(screen.getByLabelText('Name')).toHaveAccessibleName('Name')
    expect(screen.getByLabelText('Phone')).toHaveAccessibleName('Phone')
    expect(screen.getByLabelText('Tickets')).toHaveAccessibleName('Tickets')
    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument()
  })

  it('switches labels, buttons and dates to Malayalam and remembers the choice', async () => {
    const user = userEvent.setup()
    const date = istDateOffset(1)
    const { unmount } = renderApp(`/?temple=guruvayur&date=${date}`)
    expect(await screen.findByRole('heading', { name: `Darshan slots for ${formatIstDay(date, 'en')}` })).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('lang', 'en')

    await user.click(screen.getByRole('button', { name: 'മലയാളം' }))

    expect(screen.getByRole('heading', { name: 'ടിഡിബി ദർശൻ ബുക്കിംഗ്' })).toBeInTheDocument()
    expect(screen.getByLabelText('ക്ഷേത്രം')).toHaveValue('guruvayur')
    expect(screen.getByLabelText('തീയതി')).toBeInTheDocument()
    const heading = screen.getByRole('heading', { name: /ദർശൻ സ്ലോട്ടുകൾ/ })
    expect(heading).toHaveTextContent(formatIstDay(date, 'ml'))
    expect(heading).toHaveTextContent(/ഡിസംബർ|ജനുവരി|ഫെബ്രുവരി|മാർച്ച്|ഏപ്രിൽ|മേയ്|ജൂൺ|ജൂലൈ|ഓഗസ്റ്റ്|സെപ്റ്റംബർ|ഒക്‌ടോബർ|നവംബർ/)
    expect(heading).not.toHaveTextContent(formatIstDay(date, 'en'))
    await user.click(await screen.findByRole('button', { name: /50 ൽ 10 ബാക്കി/ }))
    expect(screen.getByRole('button', { name: 'ബുക്ക് ചെയ്യുക' })).toBeInTheDocument()
    expect(screen.getByLabelText('പേര്')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'ബുക്ക് ചെയ്യുക' }))
    expect(await screen.findByText('പേര് നിർബന്ധമാണ്')).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('lang', 'ml')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ml')

    unmount()
    renderApp()
    expect(screen.getByRole('heading', { name: 'ടിഡിബി ദർശൻ ബുക്കിംഗ്' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'മലയാളം' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('restores the language saved in localStorage on the next visit', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ml')
    await act(() => i18n.changeLanguage())
    renderApp()
    expect(screen.getByRole('heading', { name: 'ടിഡിബി ദർശൻ ബുക്കിംഗ്' })).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('lang', 'ml')
  })
})
