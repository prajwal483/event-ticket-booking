import { fromCents, toCents } from '../../src/domain/money';
import { ValidationError } from '../../src/domain/errors';

describe('toCents', () => {
  it('converts a decimal amount to whole cents', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0)).toBe(0);
  });

  it('rejects amounts with more than two decimal places', () => {
    expect(() => toCents(10.999)).toThrow(ValidationError);
  });

  it('rejects negative amounts', () => {
    expect(() => toCents(-1)).toThrow(ValidationError);
  });
});

describe('fromCents', () => {
  it('converts cents back to a decimal amount', () => {
    expect(fromCents(5997)).toBe(59.97);
  });

  it('keeps multiplication exact when done in cents', () => {
    expect(fromCents(toCents(19.99) * 3)).toBe(59.97);
  });
});
