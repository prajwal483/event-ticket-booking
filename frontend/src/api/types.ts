// Shapes returned by the backend API (see backend/src/presenters.ts).

export type Role = 'USER' | 'ADMIN'

export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const
export type Category = (typeof CATEGORIES)[number]

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

export interface AuthResponse {
  token: string
  user: User
}

export interface Event {
  id: string
  code: string
  name: string
  venue: string
  category: Category
  /** ISO date-time */
  startsAt: string
  price: number
  seatsAvailable: number
}

export interface Booking {
  id: string
  eventId: string
  tickets: number
  totalPrice: number
  bookedAt: string
  status: 'CONFIRMED' | 'CANCELLED'
  cancelledAt: string | null
  cancellable: boolean
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'startsAt'>
}

export interface EventSearch {
  name?: string
  venue?: string
  category?: Category | ''
  /** YYYY-MM-DD */
  from?: string
  /** YYYY-MM-DD */
  to?: string
  minPrice?: string
  maxPrice?: string
}
