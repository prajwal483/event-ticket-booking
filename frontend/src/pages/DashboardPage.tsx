import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../api/client'
import { bookTickets, fetchEvents } from '../api/events'
import type { Event, EventSearch } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { BookingDialog } from '../components/BookingDialog'
import { EventCard } from '../components/EventCard'
import { SearchBar } from '../components/SearchBar'
import { useToast } from '../components/Toast'
import { ErrorBanner, Spinner } from '../components/ui'
import { formatPrice } from '../format'
import { useNow } from '../useNow'

export function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const now = useNow()
  const [filters, setFilters] = useState<EventSearch>({})
  const [events, setEvents] = useState<Event[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [booking, setBooking] = useState<Event | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setEvents(await fetchEvents(filters))
    } catch (err) {
      setError(errorMessage(err))
      setEvents([])
    }
  }, [filters])

  useEffect(() => {
    void load()
  }, [load])

  async function confirmBooking(tickets: number) {
    if (!booking) return
    const result = await bookTickets(booking.id, tickets)
    setBooking(null)
    toast(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${booking.name} · ${formatPrice(result.totalPrice)}`)
    await load()
  }

  const searching = Object.keys(filters).length > 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Hi {user?.name.split(' ')[0]}, what are we seeing next?</h1>
        <p className="mt-1 text-slate-500">Browse upcoming concerts, conferences, sports and theatre.</p>
      </div>

      <SearchBar onSearch={setFilters} />
      <ErrorBanner message={error} />

      {events === null ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center text-slate-500">
          {searching ? 'No events match those filters.' : 'No upcoming events yet. Check back soon!'}
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {events.length} {events.length === 1 ? 'event' : 'events'}
            {searching ? ' found' : ' coming up'}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} now={now} onBook={setBooking} />
            ))}
          </div>
        </>
      )}

      {booking && <BookingDialog event={booking} onConfirm={confirmBooking} onClose={() => setBooking(null)} />}
    </div>
  )
}
