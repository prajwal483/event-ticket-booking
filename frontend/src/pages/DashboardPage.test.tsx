import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Event } from '../api/types'
import { mockFetch, renderAt, signInAs } from '../test/utils'
import { DashboardPage } from './DashboardPage'

const rockNight: Event = {
  id: 'e1',
  code: 'ROCK24',
  name: 'Rock Night',
  venue: 'Pune Arena',
  category: 'CONCERT',
  startsAt: '2030-01-10T14:30:00.000Z',
  price: 19.99,
  seatsAvailable: 10,
}

describe('DashboardPage', () => {
  beforeEach(() => signInAs({ name: 'Asha Patel' }))

  it('greets the user and lists upcoming events', async () => {
    const fetchSpy = mockFetch({ body: [rockNight] })
    renderAt('/', <DashboardPage />)

    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.getByText(/Hi Asha/)).toBeInTheDocument()
    expect(screen.getByText('1 event coming up')).toBeInTheDocument()
    expect(String(fetchSpy.mock.calls[0][0])).toMatch(/\/api\/events$/)
  })

  it('searches with the filters the user entered', async () => {
    const fetchSpy = mockFetch({ body: [rockNight] }, { body: [] })
    renderAt('/', <DashboardPage />)
    await screen.findByText('Rock Night')

    await userEvent.type(screen.getByLabelText('Name'), 'jazz')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('No events match those filters.')).toBeInTheDocument()
    expect(String(fetchSpy.mock.calls[1][0])).toMatch(/\/api\/events\/search\?name=jazz$/)
  })

  it('books tickets and reloads the list so the new seat count shows', async () => {
    const fetchSpy = mockFetch(
      { body: [rockNight] },
      { status: 201, body: { id: 'b1', totalPrice: 39.98 } },
      { body: [{ ...rockNight, seatsAvailable: 8 }] },
    )
    renderAt('/', <DashboardPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Book' }))
    const dialog = screen.getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add a ticket' }))
    await userEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByText('8 seats left')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const [url, init] = fetchSpy.mock.calls[1]
    expect(String(url)).toMatch(/\/api\/events\/e1\/book$/)
    expect(JSON.parse(String(init?.body))).toEqual({ tickets: 2 })
  })

  it('shows a friendly message when the server cannot be reached', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'))
    renderAt('/', <DashboardPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server')
  })
})
