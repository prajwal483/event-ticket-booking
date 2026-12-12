import type { Event } from '../api/types'
import { CATEGORY_LABELS } from '../format'

const posterDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
})

/** Decorative category artwork; semantic event details appear below the poster. */
export function EventPoster({
  event,
}: {
  event: Pick<Event, 'name' | 'category' | 'startsAt'>
}) {
  return (
    <div
      className={`event-poster poster-${event.category.toLowerCase()}`}
      aria-hidden="true"
    >
      <svg className="poster-art" viewBox="0 0 400 280" fill="none">
        {event.category === 'CONCERT' ? (
          <g stroke="currentColor" strokeWidth="2">
            {[60, 84, 108, 132, 156, 180].map((r) => (
              <circle key={r} cx="320" cy="195" r={r} />
            ))}
          </g>
        ) : event.category === 'CONFERENCE' ? (
          <g stroke="currentColor" strokeWidth="24">
            {[0, 30, 60, 90, 120, 150].map((angle) => (
              <path
                key={angle}
                d="M265 12V268"
                transform={`rotate(${angle} 265 140)`}
              />
            ))}
          </g>
        ) : event.category === 'SPORTS' ? (
          <g stroke="currentColor" strokeWidth="1.5">
            <path d="M195 0v280M105 0v280M15 0v280M285 0v280M375 0v280M0 70h400M0 140h400M0 210h400" />
            <circle cx="285" cy="140" r="90" />
          </g>
        ) : (
          <g stroke="currentColor" strokeWidth="2">
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={`M${175 + i * 30} 280V110a${85 - i * 12} ${85 - i * 12} 0 0 1 ${170 - i * 24} 0V280`}
              />
            ))}
          </g>
        )}
      </svg>
      <div className="poster-top">
        <span>{CATEGORY_LABELS[event.category] ?? 'Live event'}</span>
        <span>{posterDate.format(new Date(event.startsAt))}</span>
      </div>
      <p className="poster-name" data-title={event.name} />
      <div className="poster-bottom">
        <span>IN PERSON. IN THE MOMENT.</span>
        <span>↗</span>
      </div>
    </div>
  )
}
