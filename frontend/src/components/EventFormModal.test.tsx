import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import type { Event } from '../api/types'
import { EventFormModal } from './EventFormModal'

const existing: Event = {
  id: 'e1',
  code: 'ROCK24',
  name: 'Rock Night',
  venue: 'Pune Arena',
  category: 'CONCERT',
  startsAt: '2030-01-10T14:30:00.000Z',
  price: 19.99,
  seatsAvailable: 100,
}

describe('EventFormModal', () => {
  it('creates an event from the filled-in form, reading the time as India time', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<EventFormModal onSubmit={onSubmit} onClose={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Event code'), 'JAZZ1')
    await userEvent.type(screen.getByLabelText('Name'), 'Jazz Evening')
    await userEvent.type(screen.getByLabelText('Venue'), 'Kala Academy')
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'CONCERT')
    await userEvent.type(screen.getByLabelText('Date and time (IST)'), '2030-02-01T19:30')
    await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '499.50')
    await userEvent.type(screen.getByLabelText('Seats'), '80')
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'JAZZ1',
      name: 'Jazz Evening',
      venue: 'Kala Academy',
      category: 'CONCERT',
      startsAt: '2030-02-01T14:00:00.000Z',
      price: 499.5,
      seatsAvailable: 80,
    })
  })

  it('refuses to submit an incomplete form', async () => {
    const onSubmit = vi.fn()
    render(<EventFormModal onSubmit={onSubmit} onClose={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Name'), 'Jazz Evening')
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Please fill in every field')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('edits an event without a seats field, pre-filled with its details', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<EventFormModal event={existing} onSubmit={onSubmit} onClose={vi.fn()} />)

    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Date and time (IST)')).toHaveValue('2030-01-10T20:00')

    await userEvent.clear(screen.getByLabelText('Name'))
    await userEvent.type(screen.getByLabelText('Name'), 'Rock Night II')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Rock Night II' })
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('seatsAvailable')
  })

  it('edits a past venue without resending or rounding the unchanged start time', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<EventFormModal event={{ ...existing, startsAt: '2020-01-10T14:30:45.123Z' }} onSubmit={onSubmit} onClose={vi.fn()} />)
    await userEvent.clear(screen.getByLabelText('Venue'))
    await userEvent.type(screen.getByLabelText('Venue'), 'New venue')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onSubmit).toHaveBeenCalledWith({ venue: 'New venue' })
  })

  it("shows the server's error, such as a duplicate code", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('x'))
    render(<EventFormModal event={existing} onSubmit={onSubmit} onClose={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Name'), ' changed')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})
