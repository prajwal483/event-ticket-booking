// Users are in India, so a "day" in search filters means a day in IST (UTC+05:30, no DST).
const IST_OFFSET = '+05:30';

/** First instant of the given YYYY-MM-DD day in India. */
export function istDayStart(date: string): Date {
  return new Date(`${date}T00:00:00.000${IST_OFFSET}`);
}

/** Last instant of the given YYYY-MM-DD day in India. */
export function istDayEnd(date: string): Date {
  return new Date(`${date}T23:59:59.999${IST_OFFSET}`);
}
