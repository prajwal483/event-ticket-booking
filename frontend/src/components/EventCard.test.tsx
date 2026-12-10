import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import type { Event } from '../api/types'
import { EventCard } from './EventCard'

const NOW = new Date('2026-12-10T12:00:00Z')

const rockNight: Event = {
  id: 'e1',
  code: 'ROCK24',
  name: 'Rock Night',
  venue: 'Pune Arena',
  category: 'CONCERT',
  startsAt: '2026-12-20T14:30:00.000Z',
  price: 19.99,
  seatsAvailable: 42,
}

describe('EventCard', () => {
  it('shows the event details and an enabled Book button', async () => {
    const onBook = vi.fn()
    render(<EventCard event={rockNight} now={NOW} onBook={onBook} />)

    expect(screen.getByText('Rock Night')).toBeInTheDocument()
    expect(screen.getByText('Pune Arena')).toBeInTheDocument()
    expect(screen.getByText('₹19.99')).toBeInTheDocument()
    expect(screen.getByText('42 seats left')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Book' }))
    expect(onBook).toHaveBeenCalledWith(rockNight)
  })

  it('disables booking when the event is sold out', () => {
    render(<EventCard event={{ ...rockNight, seatsAvailable: 0 }} now={NOW} onBook={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled()
  })

  it('disables booking once the event has started', () => {
    render(<EventCard event={{ ...rockNight, startsAt: '2026-12-10T11:00:00.000Z' }} now={NOW} onBook={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Started' })).toBeDisabled()
  })
})
