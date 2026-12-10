import { istDayEnd, istDayStart } from '../../src/domain/istDateRange';

describe('IST day boundaries', () => {
  it('starts the day at midnight India time', () => {
    expect(istDayStart('2026-12-20').toISOString()).toBe('2026-12-19T18:30:00.000Z');
  });

  it('ends the day at the last millisecond India time', () => {
    expect(istDayEnd('2026-12-20').toISOString()).toBe('2026-12-20T18:29:59.999Z');
  });
});
