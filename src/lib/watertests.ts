// The farm's own water tests over time, saved only on this phone. From them: is the well getting saltier?

export interface WaterTest {
  /** Day of the test, YYYY-MM-DD. */
  date: string;
  /** Water salinity, dS/m. */
  ec: number;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MS_YEAR = 365.25 * 24 * 3600 * 1000;

/** Keep only valid entries from storage, one per day, oldest first. */
export function cleanTests(raw: unknown): WaterTest[] {
  if (!Array.isArray(raw)) return [];
  const byDay = new Map<string, number>();
  for (const t of raw) {
    if (!t || typeof t !== 'object') continue;
    const { date, ec } = t as Record<string, unknown>;
    if (typeof date !== 'string' || !DAY.test(date) || Number.isNaN(Date.parse(date))) continue;
    if (typeof ec !== 'number' || !Number.isFinite(ec) || ec < 0 || ec > 60) continue;
    byDay.set(date, ec);
  }
  return [...byDay].map(([date, ec]) => ({ date, ec })).sort((a, b) => a.date.localeCompare(b.date));
}

/** Add or replace the test for that day. */
export function addTest(tests: WaterTest[], test: WaterTest): WaterTest[] {
  return cleanTests([...tests.filter((t) => t.date !== test.date), test]);
}

export interface Trend {
  /** Change in dS/m per year (least-squares line through all tests). */
  perYear: number;
  /** Where that line reaches in `years` years after the latest test, never below 0. */
  projected: number;
  years: number;
}

/**
 * A straight-line trend, only when there are 2+ tests at least 6 months apart (shorter spans mostly show
 * season-to-season noise). It is a simple projection from the farm's own numbers, not a groundwater model.
 */
export function waterTrend(tests: WaterTest[], years = 5): Trend | null {
  if (tests.length < 2) return null;
  const xs = tests.map((t) => Date.parse(t.date) / MS_YEAR);
  const span = Math.max(...xs) - Math.min(...xs);
  if (span < 0.5) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = tests.reduce((a, t) => a + t.ec, 0) / tests.length;
  let num = 0;
  let den = 0;
  xs.forEach((x, i) => {
    num += (x - mx) * (tests[i]!.ec - my);
    den += (x - mx) ** 2;
  });
  const perYear = num / den;
  const lastX = Math.max(...xs);
  const projected = Math.max(0, my + perYear * (lastX + years - mx));
  return { perYear, projected, years };
}
