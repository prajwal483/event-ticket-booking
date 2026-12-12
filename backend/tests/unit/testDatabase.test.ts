import { assertTestDatabase } from '../support/testDatabase';

describe('test database safety', () => {
  const target = 'postgresql://postgres:postgres@localhost:5432/ticketly_test';
  it('accepts a dedicated local test database', () => {
    expect(() => assertTestDatabase(target, target)).not.toThrow();
  });
  it.each([
    ['file:./test.db', target],
    ['postgresql://localhost/ticketly', target],
    [target, 'postgresql://localhost/ticketly'],
    ['postgresql://example.com/ticketly_test', 'postgresql://example.com/ticketly_test'],
    ['postgresql://localhost/ticketly_test', 'postgresql://127.0.0.1/other_test'],
  ])('rejects unsafe or mismatched database targets', (runtime, direct) => {
    expect(() => assertTestDatabase(runtime, direct)).toThrow();
  });
});
