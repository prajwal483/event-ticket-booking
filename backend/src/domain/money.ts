import { ValidationError } from './errors';

// Floating-point noise allowed when checking for "at most two decimals".
const EPSILON = 1e-6;

/** Converts an amount like 19.99 into integer cents (1999). */
export function toCents(amount: number): number {
  if (amount < 0) {
    throw new ValidationError('Price cannot be negative');
  }
  const cents = Math.round(amount * 100);
  if (Math.abs(amount * 100 - cents) > EPSILON) {
    throw new ValidationError('Price can have at most two decimal places');
  }
  return cents;
}

/** Converts integer cents back into a decimal amount. */
export function fromCents(cents: number): number {
  return cents / 100;
}
