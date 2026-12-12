import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelBooking, fetchMyBookings } from '../api/bookings'
import { errorMessage } from '../api/client'
import type { Booking } from '../api/types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { Button, ErrorBanner, Spinner } from '../components/ui'
import { formatDateTime, formatPrice } from '../format'
import { useNow } from '../useNow'

function StatusPill({ booking, now }: { booking: Booking; now: Date }) {
  if (booking.status === 'CANCELLED') {
    return <span className="status-tag">Cancelled</span>
  }
  if (!booking.cancellable || new Date(booking.event.startsAt) <= now) {
    return <span className="status-tag status-started">Event started</span>
  }
  return <span className="status-tag status-confirmed">Confirmed</span>
}

export function MyBookingsPage() {
  const toast = useToast()
  const now = useNow()
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toCancel, setToCancel] = useState<Booking | null>(null)

  const load = useCallback(async () => {
    try {
      setBookings(await fetchMyBookings())
    } catch (err) {
      setError(errorMessage(err))
      setBookings([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function confirmCancel() {
    if (!toCancel) return
    await cancelBooking(toCancel.id)
    toast(
      `Cancelled your booking for ${toCancel.event.name}. Your seats are released.`,
    )
    setToCancel(null)
    await load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">My bookings</h1>
        <p className="page-description">
          You can cancel a booking any time before the event starts.
        </p>
      </div>
      <ErrorBanner message={error} />

      {bookings === null ? (
        <Spinner label="Loading your bookings" />
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          You haven't booked anything yet.{' '}
          <Link to="/" className="font-semibold text-brand-600 hover:underline">
            Find an event
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {bookings.map((booking) => (
            <li
              key={booking.id}
              className={`booking-row${booking.status === 'CANCELLED' ? ' cancelled' : ''}`}
            >
              <div className="booking-date" aria-hidden="true">
                <span>
                  {new Intl.DateTimeFormat('en-GB', {
                    month: 'short',
                    timeZone: 'Asia/Kolkata',
                  }).format(new Date(booking.event.startsAt))}
                </span>
                <strong>
                  {new Intl.DateTimeFormat('en-GB', {
                    day: '2-digit',
                    timeZone: 'Asia/Kolkata',
                  }).format(new Date(booking.event.startsAt))}
                </strong>
              </div>
              <div className="booking-info">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-ink">
                    {booking.event.name}
                  </h2>
                  <StatusPill booking={booking} now={now} />
                </div>
                <p className="mt-1 text-sm text-muted">
                  {booking.event.venue} ·{' '}
                  {formatDateTime(booking.event.startsAt)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Booked {formatDateTime(booking.bookedAt)}
                </p>
              </div>
              <div className="booking-price">
                <p className="font-semibold text-ink">
                  {formatPrice(booking.totalPrice)}
                </p>
                <p className="text-sm text-muted">
                  {booking.tickets}{' '}
                  {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
              </div>
              {booking.cancellable &&
                new Date(booking.event.startsAt) > now && (
                  <Button
                    variant="secondary"
                    aria-label="Cancel booking"
                    onClick={() => setToCancel(booking)}
                  >
                    Cancel
                  </Button>
                )}
            </li>
          ))}
        </ul>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Your ${toCancel.tickets} ${toCancel.tickets === 1 ? 'ticket' : 'tickets'} for ${toCancel.event.name} will be released for others to book.`}
          confirmLabel="Yes, cancel it"
          onConfirm={confirmCancel}
          onClose={() => setToCancel(null)}
        />
      )}
    </div>
  )
}
