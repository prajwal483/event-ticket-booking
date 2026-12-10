// All dates are shown in India time, matching how the API interprets search dates.
const TIME_ZONE = 'Asia/Kolkata'

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const dateTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatPrice(amount: number): string {
  return currency.format(amount)
}

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}

/** Price × tickets without floating-point noise (19.99 × 3 = 59.97, not 59.970000000000006). */
export function totalPrice(price: number, tickets: number): number {
  return (Math.round(price * 100) * tickets) / 100
}

/** Converts an ISO date-time to the value a `datetime-local` input expects, in India time. */
export function toIstInputValue(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() + 5.5 * 60 * 60 * 1000)
  return shifted.toISOString().slice(0, 16)
}

/** Converts a `datetime-local` value typed in India time back to an ISO date-time. */
export function fromIstInputValue(value: string): string {
  return new Date(`${value}:00+05:30`).toISOString()
}

export const CATEGORY_LABELS: Record<string, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
}
