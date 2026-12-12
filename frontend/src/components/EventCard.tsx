import type { Event } from '../api/types'
import { CATEGORY_LABELS, formatDateTime, formatPrice } from '../format'
import { Button } from './ui'
import { EventPoster } from './EventPoster'

/** Why an event can't be booked right now, or null if it can. */
export function bookingBlocker(
  event: Event,
  now: Date,
): 'Sold out' | 'Started' | null {
  if (new Date(event.startsAt) <= now) return 'Started'
  if (event.seatsAvailable === 0) return 'Sold out'
  return null
}

interface Props {
  event: Event
  now: Date
  onBook(event: Event): void
}

export function EventCard({ event, now, onBook }: Props) {
  const blocker = bookingBlocker(event, now)
  const fewLeft = !blocker && event.seatsAvailable <= 10

  return (
    <article className="event-card">
      <EventPoster event={event} />
      <div className="event-info">
        <div className="event-category">
          <span>{CATEGORY_LABELS[event.category]}</span>
          <span>{event.code}</span>
        </div>
        <h3 className="event-title">{event.name}</h3>
        <p className="event-detail">{event.venue}</p>
        <p className="event-detail">{formatDateTime(event.startsAt)}</p>
      </div>
      <div className="event-bottom">
        <div>
          <p className="event-price">{formatPrice(event.price)}</p>
          <p className={`seat-caption${fewLeft ? ' few' : ''}`}>
            {event.seatsAvailable}{' '}
            {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
          </p>
        </div>
        <Button disabled={blocker !== null} onClick={() => onBook(event)}>
          {blocker ?? 'Book'}
        </Button>
      </div>
    </article>
  )
}
