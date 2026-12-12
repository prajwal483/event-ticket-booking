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
    return <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Cancelled</span>
  }
  if (!booking.cancellable || new Date(booking.event.startsAt) <= now) {
    return <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">Event started</span>
  }
  return <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Confirmed</span>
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
    toast(`Cancelled your booking for ${toCancel.event.name}. Your seats are released.`)
    setToCancel(null)
    await load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My bookings</h1>
        <p className="mt-1 text-slate-500">You can cancel a booking any time before the event starts.</p>
      </div>
      <ErrorBanner message={error} />

      {bookings === null ? (
        <Spinner label="Loading your bookings" />
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center text-slate-500">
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
              className={`flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${
                booking.status === 'CANCELLED' ? 'opacity-70' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-900">{booking.event.name}</h2>
                  <StatusPill booking={booking} now={now} />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {booking.event.venue} · {formatDateTime(booking.event.startsAt)}
                </p>
                <p className="mt-1 text-xs text-slate-400">Booked {formatDateTime(booking.bookedAt)}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-slate-900">{formatPrice(booking.totalPrice)}</p>
                <p className="text-sm text-slate-500">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
              </div>
              {booking.cancellable && new Date(booking.event.startsAt) > now && (
                <Button variant="secondary" aria-label="Cancel booking" onClick={() => setToCancel(booking)}>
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
