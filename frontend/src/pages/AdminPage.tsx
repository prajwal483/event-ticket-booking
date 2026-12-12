import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../api/client'
import { addSeats, createEvent, deleteEvent, fetchEvents, updateEvent, type EventInput, type EventUpdate } from '../api/events'
import type { Event } from '../api/types'
import { AddSeatsModal } from '../components/AddSeatsModal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EventFormModal } from '../components/EventFormModal'
import { useToast } from '../components/Toast'
import { Button, ErrorBanner, Spinner } from '../components/ui'
import { CATEGORY_LABELS, formatDateTime, formatPrice } from '../format'

// Admins see every event, past ones included, so a search from a date far in the past.
const ALL_EVENTS = { from: '2000-01-01' }

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: Event }
  | { kind: 'seats'; event: Event }
  | { kind: 'delete'; event: Event }

export function AdminPage() {
  const toast = useToast()
  const [events, setEvents] = useState<Event[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)

  const load = useCallback(async () => {
    try {
      setEvents(await fetchEvents(ALL_EVENTS))
    } catch (err) {
      setError(errorMessage(err))
      setEvents([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  /** Runs an admin action, then closes the dialog, confirms with a toast and reloads. */
  async function finish(action: Promise<unknown>, message: string) {
    await action
    setDialog(null)
    toast(message)
    await load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage events</h1>
          <p className="mt-1 text-slate-500">Create, edit and remove events, and add seats when demand grows.</p>
        </div>
        <Button onClick={() => setDialog({ kind: 'create' })}>+ New event</Button>
      </div>
      <ErrorBanner message={error} />

      {events === null ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center text-slate-500">
          No events yet. Create the first one!
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Seats</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{event.name}</p>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{event.code}</span> · {event.venue}
                    </p>
                  </td>
                  <td className="px-4 py-3">{CATEGORY_LABELS[event.category]}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(event.startsAt)}</td>
                  <td className="px-4 py-3 text-right">{formatPrice(event.price)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{event.seatsAvailable}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" aria-label={`Edit ${event.name}`} onClick={() => setDialog({ kind: 'edit', event })}>
                        Edit
                      </Button>
                      <Button variant="ghost" aria-label={`Add seats to ${event.name}`} onClick={() => setDialog({ kind: 'seats', event })}>
                        + Seats
                      </Button>
                      <Button variant="ghost" className="text-rose-600" aria-label={`Delete ${event.name}`} onClick={() => setDialog({ kind: 'delete', event })}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === 'create' && (
        <EventFormModal
          onSubmit={(values) => finish(createEvent(values as EventInput), 'Event created')}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'edit' && (
        <EventFormModal
          event={dialog.event}
          onSubmit={(values) => finish(updateEvent(dialog.event.id, values as EventUpdate), 'Event updated')}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsModal
          event={dialog.event}
          onSubmit={(seats) => finish(addSeats(dialog.event.id, seats), `Added ${seats} seats to ${dialog.event.name}`)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          message="This removes the event permanently. Events with booking history can't be deleted."
          confirmLabel="Delete event"
          onConfirm={() => finish(deleteEvent(dialog.event.id), `Deleted ${dialog.event.name}`)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}
