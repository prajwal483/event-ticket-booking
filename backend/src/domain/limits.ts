/*
 * Upper bounds that keep every stored number inside the database's 32-bit
 * integer columns (max 2,147,483,647). Without them, one typo such as an extra
 * few zeros on a price is written to the database and then breaks every read.
 */

/** Highest ticket price, in rupees (₹1 lakh). */
export const MAX_PRICE = 100_000;

/** Most seats one event can have available at once. */
export const MAX_SEATS = 100_000;

/** Highest total for a single booking, in paise (₹2 crore). */
export const MAX_BOOKING_TOTAL_CENTS = 2_000_000_000;
