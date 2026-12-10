import { apiFetch } from './client'
import type { Booking } from './types'

export function fetchMyBookings() {
  return apiFetch<Booking[]>('/api/bookings/me')
}

export function cancelBooking(id: string) {
  return apiFetch<Booking>(`/api/bookings/${id}/cancel`, { method: 'POST' })
}
