import { describe, expect, it } from 'vitest';
import { formatVisit, today } from './visit';

describe('formatVisit', () => {
  it('is empty without a date, even if a time was picked', () => {
    expect(formatVisit('', 'Morning', 'en')).toBe('');
  });

  it('writes the date, with the time of day only when picked', () => {
    expect(formatVisit('2026-12-15', '', 'en')).toMatch(/Tue.*15.*Dec.*2026/);
    expect(formatVisit('2026-12-15', '', 'en')).not.toMatch(/,.*Morning/);
    expect(formatVisit('2026-12-15', 'Morning', 'en')).toMatch(/2026, Morning$/);
  });

  it('writes Malay for Malay guests', () => {
    expect(formatVisit('2026-12-15', '', 'ms')).toMatch(/Sel.*15.*Dis.*2026/);
  });
});

describe('today', () => {
  it('uses the local calendar day', () => {
    expect(today(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  });
});
