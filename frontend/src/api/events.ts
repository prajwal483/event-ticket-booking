import { apiFetch } from './client'
import { toQueryString } from './searchQuery'
import type { Booking, Event, EventSearch } from './types'

export type EventInput = Omit<Event, 'id'>
export type EventUpdate = Partial<Omit<EventInput, 'seatsAvailable'>>

/** Upcoming events, or a filtered search when any filter is set. */
export function fetchEvents(filters: EventSearch = {}) {
  const query = toQueryString(filters)
  return apiFetch<Event[]>(query ? `/api/events/search?${query}` : '/api/events')
}

export function createEvent(input: EventInput) {
  return apiFetch<Event>('/api/events', { method: 'POST', json: input })
}

export function updateEvent(id: string, changes: EventUpdate) {
  return apiFetch<Event>(`/api/events/${id}`, { method: 'PUT', json: changes })
}

export function deleteEvent(id: string) {
  return apiFetch<void>(`/api/events/${id}`, { method: 'DELETE' })
}

export function addSeats(id: string, seats: number) {
  return apiFetch<Event>(`/api/events/${id}/add-seats`, { method: 'POST', json: { seats } })
}

export function bookTickets(eventId: string, tickets: number) {
  return apiFetch<Booking>(`/api/events/${eventId}/book`, { method: 'POST', json: { tickets } })
}
