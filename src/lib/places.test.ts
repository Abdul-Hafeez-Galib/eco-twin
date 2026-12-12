import { describe, expect, it } from 'vitest';
import { mapsLink, nearestPlace } from './places';
import { inArea } from './types';
import { STRINGS } from '../i18n/strings';

describe('places', () => {
  it('names the nearest town in the chosen language', () => {
    expect(nearestPlace({ lat: 23.7, lng: 53.68 }, 'en')).toBe('Madinat Zayed');
    expect(nearestPlace({ lat: 23.7, lng: 53.68 }, 'ar')).toBe('مدينة زايد');
    expect(nearestPlace({ lat: 24.1, lng: 52.7 }, 'en')).toBe('Ruwais');
  });

  it('builds a maps link with 5 decimals', () => {
    expect(mapsLink({ lat: 23.5, lng: 53.25 })).toContain('query=23.50000,53.25000');
  });

  it('accepts Al Dhafra and rejects Dubai', () => {
    expect(inArea(23.68, 53.7)).toBe(true);
    expect(inArea(25.2, 55.27)).toBe(false);
  });
});

describe('translations', () => {
  it('every Arabic string is filled in and keeps the same placeholders', () => {
    for (const key of Object.keys(STRINGS.en) as (keyof typeof STRINGS.en)[]) {
      const en = STRINGS.en[key];
      const ar = STRINGS.ar[key];
      expect(ar.trim(), key).not.toBe('');
      const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
      expect(vars(ar), key).toBe(vars(en));
    }
  });
});

describe('reporting area', () => {
  it('covers every Al Dhafra town we name, and leaves out Abu Dhabi city', async () => {
    const { PLACES } = await import('./places');
    for (const p of PLACES) expect(inArea(p.lat, p.lng), p.name.en).toBe(true);
    expect(inArea(24.45, 54.37)).toBe(false); // Abu Dhabi city
    expect(inArea(24.35, 54.5)).toBe(false); // Mussafah
    expect(inArea(23.5, 51.8)).toBe(false); // Saudi Arabia, inside the old rectangle
    expect(inArea(24.9, 51.5)).toBe(false); // Qatar
    expect(inArea(23.1, 54.6)).toBe(true); // south-east Al Dhafra desert, outside the old rectangle
    expect(inArea(24.29, 53.27)).toBe(true); // Marawah island
    expect(inArea(NaN, NaN)).toBe(false);
    expect(inArea(0, 0)).toBe(false); // a broken link like ?at=, must not count as inside
  });
});

describe('mangrove sites', () => {
  it('are all inside Al Dhafra, named in both languages, with an official https source', async () => {
    const { MANGROVE_SITES } = await import('./mangroves');
    expect(MANGROVE_SITES.length).toBeGreaterThan(0);
    for (const s of MANGROVE_SITES) {
      expect(inArea(s.lat, s.lng)).toBe(true);
      expect(s.name.en.length).toBeGreaterThan(0);
      expect(s.name.ar.length).toBeGreaterThan(0);
      expect(s.sources.length).toBeGreaterThan(0);
      for (const src of s.sources) expect(src.url.startsWith('https://')).toBe(true);
    }
  });
});

describe('report categories', () => {
  it('every category has a colour and a label in both languages', async () => {
    const { CATEGORIES, CATEGORY_COLORS } = await import('./types');
    for (const c of CATEGORIES) {
      expect(CATEGORY_COLORS[c]).toMatch(/^#[0-9a-f]{6}$/i);
      expect(STRINGS.en[`cat_${c}` as keyof typeof STRINGS.en]).toBeTruthy();
      expect(STRINGS.ar[`cat_${c}` as keyof typeof STRINGS.ar]).toBeTruthy();
    }
  });
});

describe('QR poster', () => {
  it('encodes a portal link as a square QR matrix with finder patterns', async () => {
    const { qrMatrix } = await import('./poster');
    const m = qrMatrix('https://eco-twin-aldhafra.vercel.app/#/report?at=24.28650,53.25940');
    const n = m.length;
    expect(n).toBeGreaterThanOrEqual(21);
    expect((n - 17) % 4).toBe(0); // QR sizes are 21, 25, 29, ...
    for (const row of m) expect(row.length).toBe(n);
    // The three corner finder squares start with a dark module.
    expect(m[0]![0]).toBe(true);
    expect(m[0]![n - 1]).toBe(true);
    expect(m[n - 1]![0]).toBe(true);
  });
});

describe('alert after a report', () => {
  it('only uses official numbers from the contacts list', async () => {
    const { ALERT_CONTACTS } = await import('./alert');
    const { CONTACTS } = await import('./contacts');
    const known = new Set(CONTACTS.map((c) => c.tel));
    for (const tels of Object.values(ALERT_CONTACTS)) for (const tel of tels ?? []) expect(known.has(tel)).toBe(true);
  });

  it('shares the place with coordinates and a map link', async () => {
    const { alertShare } = await import('./alert');
    const s = alertShare({ lat: 24.2865, lng: 53.2594 }, 'Oil spill', 'Near Al Mirfa');
    expect(s.text).toBe('Oil spill · Near Al Mirfa (24.28650, 53.25940)');
    expect(s.url).toContain('24.28650,53.25940');
  });
});
