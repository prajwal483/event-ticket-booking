import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import type { Event } from '../api/types'
import { BookingDialog } from './BookingDialog'

const event: Event = {
  id: 'e1',
  code: 'ROCK24',
  name: 'Rock Night',
  venue: 'Pune Arena',
  category: 'CONCERT',
  startsAt: '2026-12-20T14:30:00.000Z',
  price: 19.99,
  seatsAvailable: 3,
}

describe('BookingDialog', () => {
  it('starts at one ticket and updates the total as tickets are added', async () => {
    render(<BookingDialog event={event} onConfirm={vi.fn()} onClose={vi.fn()} />)
    expect(screen.getByText('₹19.99')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }))

    expect(screen.getByLabelText('Tickets')).toHaveTextContent('3')
    expect(screen.getByText('₹59.97')).toBeInTheDocument()
  })

  it('never goes above the seats available or below one', async () => {
    render(<BookingDialog event={event} onConfirm={vi.fn()} onClose={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Remove a ticket' })).toBeDisabled()
    for (let i = 0; i < 5; i++) await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }))

    expect(screen.getByLabelText('Tickets')).toHaveTextContent('3')
    expect(screen.getByRole('button', { name: 'Add a ticket' })).toBeDisabled()
  })

  it('confirms with the chosen number of tickets', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    render(<BookingDialog event={event} onConfirm={onConfirm} onClose={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }))
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(onConfirm).toHaveBeenCalledWith(2)
  })

  it("shows the server's error if booking fails", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('boom'))
    render(<BookingDialog event={event} onConfirm={onConfirm} onClose={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})
