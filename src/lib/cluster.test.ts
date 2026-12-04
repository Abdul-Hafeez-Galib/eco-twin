import { describe, expect, it } from 'vitest';
import { distanceKm, hotspots, since } from './cluster';

describe('hotspots', () => {
  it('0.01 degree of latitude is about 1.1 km', () => {
    const d = distanceKm({ lat: 23.5, lng: 53.5 }, { lat: 23.51, lng: 53.5 });
    expect(d).toBeGreaterThan(1.0);
    expect(d).toBeLessThan(1.2);
  });

  it('groups nearby reports and keeps far ones apart', () => {
    const h = hotspots([
      { lat: 23.5, lng: 53.5, category: 'litter' },
      { lat: 23.505, lng: 53.5, category: 'litter' },
      { lat: 23.5, lng: 53.505, category: 'dumping' },
      { lat: 24.0, lng: 52.5, category: 'oil' },
    ]);
    expect(h).toHaveLength(2);
    expect(h[0]!.count).toBe(3);
    expect(h[0]!.categories[0]).toEqual({ id: 'litter', n: 2 });
    expect(h[1]!.count).toBe(1);
  });

  it('returns nothing for no reports', () => {
    expect(hotspots([])).toEqual([]);
  });

  it('since() keeps only the last N days', () => {
    const now = new Date('2026-12-10T12:00:00Z');
    const items = [{ createdAt: '2026-12-09T00:00:00Z' }, { createdAt: '2026-12-01T00:00:00Z' }, { createdAt: 'bad' }];
    expect(since(items, 7, now)).toHaveLength(1);
  });
});
