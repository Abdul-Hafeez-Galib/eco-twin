import { describe, expect, it } from 'vitest';
import { addTest, cleanTests, waterTrend } from './watertests';

describe('water tests over time', () => {
  it('drops bad entries, keeps one per day, sorts oldest first', () => {
    const t = cleanTests([
      { date: '2025-06-01', ec: 6 },
      { date: '2024-06-01', ec: 5 },
      { date: '2025-06-01', ec: 6.5 },
      { date: 'yesterday', ec: 4 },
      { date: '2024-01-01', ec: -1 },
      { date: '2024-02-01', ec: 'x' },
      null,
    ]);
    expect(t).toEqual([
      { date: '2024-06-01', ec: 5 },
      { date: '2025-06-01', ec: 6.5 },
    ]);
    expect(cleanTests('nope')).toEqual([]);
  });

  it('replaces a test on the same day', () => {
    expect(addTest([{ date: '2025-01-01', ec: 5 }], { date: '2025-01-01', ec: 7 })).toEqual([{ date: '2025-01-01', ec: 7 }]);
  });

  it('needs 2 tests at least 6 months apart', () => {
    expect(waterTrend([{ date: '2025-01-01', ec: 5 }])).toBeNull();
    expect(waterTrend([{ date: '2025-01-01', ec: 5 }, { date: '2025-03-01', ec: 6 }])).toBeNull();
  });

  it('finds about +1 dS/m per year and projects 5 years ahead', () => {
    const tr = waterTrend([
      { date: '2023-01-01', ec: 5 },
      { date: '2024-01-01', ec: 6 },
      { date: '2025-01-01', ec: 7 },
    ])!;
    expect(tr.perYear).toBeCloseTo(1, 1);
    expect(tr.projected).toBeCloseTo(12, 0);
  });

  it('never projects below zero', () => {
    const tr = waterTrend([{ date: '2023-01-01', ec: 4 }, { date: '2024-01-01', ec: 1 }])!;
    expect(tr.perYear).toBeLessThan(0);
    expect(tr.projected).toBe(0);
  });
});
