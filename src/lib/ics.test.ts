import { describe, expect, it } from 'vitest';
import { buildIcs, escapeIcs, foldIcs, icsStamp } from './ics';

const ev = {
  uid: 'm1',
  start: '2027-01-05T12:00:00Z',
  hours: 2,
  title: 'Ghayathi litter clean-up',
  location: 'Ghayathi main roundabout, Al Dhafra',
  description: 'Bring water; gloves and bags',
  url: 'https://example.test/#/cleanups',
  lat: 23.78247,
  lng: 52.82593,
};

describe('calendar file', () => {
  it('writes UTC stamps', () => {
    expect(icsStamp(new Date('2027-01-05T12:00:00Z'))).toBe('20270105T120000Z');
  });

  it('escapes special characters', () => {
    expect(escapeIcs('a, b; c\nd')).toBe('a\\, b\\; c\\nd');
  });

  it('builds a valid event with a reminder the day before', () => {
    const s = buildIcs(ev, new Date('2026-12-12T00:00:00Z'));
    expect(s.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(s).toContain('DTSTART:20270105T120000Z');
    expect(s).toContain('DURATION:PT2H');
    expect(s).toContain('GEO:23.78247;52.82593');
    expect(s).toContain('TRIGGER:-P1D');
    expect(s).toContain('LOCATION:Ghayathi main roundabout\\, Al Dhafra');
    expect(s.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('folds long lines at 75 bytes without breaking Arabic letters', () => {
    const line = 'SUMMARY:' + 'حملة تنظيف غياثي '.repeat(8);
    const folded = foldIcs(line);
    const enc = new TextEncoder();
    for (const part of folded.split('\r\n')) expect(enc.encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.split('\r\n ').join('')).toBe(line);
  });
});
