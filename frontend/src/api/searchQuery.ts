import type { EventSearch } from './types'

/** Drops blank filters and trims text, so only what the user filled in is sent. */
export function cleanFilters(filters: EventSearch): EventSearch {
  return Object.fromEntries(
    Object.entries(filters)
      .map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])
      .filter(([, value]) => value !== '' && value !== undefined),
  )
}

export function toQueryString(filters: EventSearch): string {
  return new URLSearchParams(cleanFilters(filters) as Record<string, string>).toString()
}
