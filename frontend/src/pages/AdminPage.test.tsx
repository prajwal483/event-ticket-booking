import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Event } from '../api/types'
import { mockFetch, renderAt, signInAs } from '../test/utils'
import { AdminPage } from './AdminPage'

const rockNight: Event = {
  id: 'e1',
  code: 'ROCK24',
  name: 'Rock Night',
  venue: 'Pune Arena',
  category: 'CONCERT',
  startsAt: '2030-01-10T14:30:00.000Z',
  price: 19.99,
  seatsAvailable: 100,
}

describe('AdminPage', () => {
  beforeEach(() => signInAs({ role: 'ADMIN' }))

  it("shows the server's reason when an event cannot be deleted", async () => {
    mockFetch(
      { body: [rockNight] },
      { status: 409, body: { error: { code: 'CONFLICT', message: 'Cannot delete an event with confirmed bookings' } } },
    )
    renderAt('/admin', <AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot delete an event with confirmed bookings')
  })

  it('adds seats to an event', async () => {
    const fetchSpy = mockFetch({ body: [rockNight] }, { body: { ...rockNight, seatsAvailable: 150 } }, { body: [{ ...rockNight, seatsAvailable: 150 }] })
    renderAt('/admin', <AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }))
    const dialog = screen.getByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText('Seats to add'), '50')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }))

    expect(await screen.findByText('150')).toBeInTheDocument()
    const [url, init] = fetchSpy.mock.calls[1]
    expect(String(url)).toMatch(/\/api\/events\/e1\/add-seats$/)
    expect(JSON.parse(String(init?.body))).toEqual({ seats: 50 })
  })
})
