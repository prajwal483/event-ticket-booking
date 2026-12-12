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
    toast(
      `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${booking.name} · ${formatPrice(result.totalPrice)}`,
    )
    await load()
  }

  const searching = Object.keys(filters).length > 0

  return (
    <div className="space-y-6">
      <section className="discovery-hero">
        <div>
          <p className="eyebrow hero-greeting">
            Hi {user?.name.split(' ')[0]}, what are we seeing next?
          </p>
          <h1 className="hero-heading">
            BE THERE.
            <br />
            <span>FEEL EVERYTHING.</span>
          </h1>
          <p className="hero-description">
            Browse upcoming concerts, conferences, sports and theatre.
          </p>
        </div>
        <div className="hero-aside">
          <p className="eyebrow text-muted">
            LESS SCROLLING.
            <br />
            MORE LIVING.
            <br />
            <br />
            FIND YOUR NEXT PLAN.
          </p>
          <span className="orbit-mark" aria-hidden="true">
            ↗
          </span>
        </div>
      </section>

      <SearchBar onSearch={setFilters} />
      <ErrorBanner message={error} />

      {events === null ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <div className="empty-state">
          {searching
            ? 'No events match those filters.'
            : 'No upcoming events yet. Check back soon!'}
        </div>
      ) : (
        <>
          <div className="calendar-label eyebrow">
            <p>
              ON THE CALENDAR /{' '}
              <strong>
                {events.length} {events.length === 1 ? 'event' : 'events'}
                {searching ? ' found' : ' coming up'}
              </strong>
            </p>
            <span>UPCOMING ↓</span>
          </div>
          <div className="event-grid">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                now={now}
                onBook={setBooking}
              />
            ))}
          </div>
        </>
      )}

      {booking && (
        <BookingDialog
          event={booking}
          onConfirm={confirmBooking}
          onClose={() => setBooking(null)}
        />
      )}
    </div>
  )
}
