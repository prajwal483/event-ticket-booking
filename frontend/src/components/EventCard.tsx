import type { Event } from '../api/types'
import { CATEGORY_LABELS, formatDateTime, formatPrice } from '../format'
import { Button } from './ui'

const categoryStyles: Record<string, string> = {
  CONCERT: 'bg-fuchsia-100 text-fuchsia-800',
  CONFERENCE: 'bg-sky-100 text-sky-800',
  SPORTS: 'bg-emerald-100 text-emerald-800',
  THEATRE: 'bg-amber-100 text-amber-800',
}

/** Why an event can't be booked right now, or null if it can. */
export function bookingBlocker(event: Event, now: Date): 'Sold out' | 'Started' | null {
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
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${categoryStyles[event.category]}`}>
          {CATEGORY_LABELS[event.category]}
        </span>
        <span className="font-mono text-xs text-slate-400">{event.code}</span>
      </div>
      <h3 className="mt-3 text-lg font-semibold text-slate-900">{event.name}</h3>
      <p className="mt-1 text-sm text-slate-500">{event.venue}</p>
      <p className="mt-1 text-sm text-slate-500">{formatDateTime(event.startsAt)}</p>

      <div className="mt-auto flex items-end justify-between pt-5">
        <div>
          <p className="text-xl font-bold text-slate-900">{formatPrice(event.price)}</p>
          <p className={`text-xs ${fewLeft ? 'font-semibold text-rose-600' : 'text-slate-500'}`}>
            {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
          </p>
        </div>
        <Button disabled={blocker !== null} onClick={() => onBook(event)}>
          {blocker ?? 'Book'}
        </Button>
      </div>
    </article>
  )
}
