import { useState } from 'react'
import { errorMessage } from '../api/client'
import type { Event } from '../api/types'
import { formatDateTime, formatPrice, totalPrice } from '../format'
import { Modal } from './Modal'
import { Button, ErrorBanner } from './ui'

interface Props {
  event: Event
  onConfirm(tickets: number): Promise<void>
  onClose(): void
}

export function BookingDialog({ event, onConfirm, onClose }: Props) {
  const [tickets, setTickets] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const max = event.seatsAvailable

  async function confirm() {
    setError(null)
    setSubmitting(true)
    try {
      await onConfirm(tickets)
    } catch (err) {
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  const stepperButton = 'stepper-button'

  return (
    <Modal title={`Book tickets · ${event.name}`} onClose={onClose}>
      <p className="text-sm text-muted">
        {event.venue} · {formatDateTime(event.startsAt)}
      </p>

      <div className="booking-quantity">
        <div>
          <p className="text-sm font-medium text-ink">Tickets</p>
          <p className="text-xs text-muted">
            {formatPrice(event.price)} each · {max} available
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button type="button" aria-label="Remove a ticket" className={stepperButton} disabled={tickets <= 1} onClick={() => setTickets((t) => t - 1)}>
            −
          </button>
          <output aria-label="Tickets" className="w-8 text-center text-xl font-semibold">
            {tickets}
          </output>
          <button type="button" aria-label="Add a ticket" className={stepperButton} disabled={tickets >= max} onClick={() => setTickets((t) => t + 1)}>
            +
          </button>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm text-muted">Total</span>
        <span className="text-2xl font-bold text-ink">{formatPrice(totalPrice(event.price, tickets))}</span>
      </div>

      <ErrorBanner message={error} />

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={confirm} disabled={submitting}>
          {submitting ? 'Booking…' : 'Confirm booking'}
        </Button>
      </div>
    </Modal>
  )
}
