import { vi } from 'vitest'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Booking } from '../api/types'
import { mockFetch, renderAt, signInAs } from '../test/utils'
import { MyBookingsPage } from './MyBookingsPage'

const event = { id: 'e1', code: 'ROCK24', name: 'Rock Night', venue: 'Pune Arena', startsAt: '2030-01-10T14:30:00.000Z' }

const upcoming: Booking = {
  id: 'b1', eventId: 'e1', tickets: 2, totalPrice: 39.98, bookedAt: '2026-12-10T10:00:00.000Z',
  status: 'CONFIRMED', cancelledAt: null, cancellable: true, event,
}
const cancelled: Booking = {
  ...upcoming, id: 'b2', tickets: 1, totalPrice: 19.99, status: 'CANCELLED',
  cancelledAt: '2026-12-11T10:00:00.000Z', cancellable: false, event: { ...event, name: 'Jazz Evening' },
}

describe('MyBookingsPage', () => {
  beforeEach(() => signInAs())

  it('offers Cancel only on bookings that can still be cancelled', async () => {
    mockFetch({ body: [upcoming, cancelled] })
    renderAt('/bookings', <MyBookingsPage />)

    const rockRow = (await screen.findByText('Rock Night')).closest('li')!
    const jazzRow = screen.getByText('Jazz Evening').closest('li')!

    expect(within(rockRow).getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument()
    expect(within(jazzRow).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
    expect(within(jazzRow).getByText('Cancelled')).toBeInTheDocument()
  })

  it('removes Cancel and updates status when the event starts while open', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    try {
      vi.setSystemTime(new Date('2030-01-10T14:29:30.000Z'))
      mockFetch({ body: [upcoming] })
      renderAt('/bookings', <MyBookingsPage />)
      expect(await screen.findByRole('button', { name: 'Cancel booking' })).toBeInTheDocument()
      await act(async () => { vi.advanceTimersByTime(60_000) })
      expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
      expect(screen.getByText('Event started')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('asks for confirmation, then cancels and refreshes the list', async () => {
    const fetchSpy = mockFetch(
      { body: [upcoming] },
      { body: { ...upcoming, status: 'CANCELLED', cancellable: false } },
      { body: [{ ...upcoming, status: 'CANCELLED', cancellable: false }] },
    )
    renderAt('/bookings', <MyBookingsPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, cancel it' }))

    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(String(fetchSpy.mock.calls[1][0])).toMatch(/\/api\/bookings\/b1\/cancel$/)
  })

  it('shows a friendly message when there are no bookings', async () => {
    mockFetch({ body: [] })
    renderAt('/bookings', <MyBookingsPage />)

    expect(await screen.findByText(/haven't booked anything yet/i)).toBeInTheDocument()
  })
})
