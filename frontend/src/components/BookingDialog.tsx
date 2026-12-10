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

  const stepperButton = 'h-10 w-10 rounded-full text-lg font-bold ring-1 ring-slate-300 hover:bg-slate-100 disabled:opacity-40'

  return (
    <Modal title={`Book tickets · ${event.name}`} onClose={onClose}>
      <p className="text-sm text-slate-500">
        {event.venue} · {formatDateTime(event.startsAt)}
      </p>

      <div className="my-6 flex items-center justify-between rounded-xl bg-slate-50 p-4">
        <div>
          <p className="text-sm font-medium text-slate-700">Tickets</p>
          <p className="text-xs text-slate-500">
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
        <span className="text-sm text-slate-600">Total</span>
        <span className="text-2xl font-bold text-slate-900">{formatPrice(totalPrice(event.price, tickets))}</span>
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
