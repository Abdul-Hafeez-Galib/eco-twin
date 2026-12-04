import { describe, expect, it } from 'vitest';
import { atYear, compare, equilibriumECe, leachingRequirement, simulate, yieldPercent } from './model';
import { cropById } from './crops';

const palm = cropById('date_palm');

describe('salt model', () => {
  it('equilibrium at 15% leaching is about 1.5x water EC (FAO 29 rule of thumb)', () => {
    expect(equilibriumECe(4, 0.15) / 4).toBeCloseTo(1.15 / 0.75);
  });

  it('leaching requirement brings equilibrium exactly to the crop threshold', () => {
    const lr = leachingRequirement(4, palm.a);
    expect(lr).toBeCloseTo(0.25);
    expect(equilibriumECe(4, lr!)).toBeCloseTo(palm.a);
  });

  it('leaching requirement is impossible when water is too salty', () => {
    expect(leachingRequirement(20, palm.a)).toBeNull();
  });

  it('yield is 100% at threshold and falls by b per dS/m above it', () => {
    expect(yieldPercent(palm.a, palm)).toBe(100);
    expect(yieldPercent(palm.a + 1, palm)).toBeCloseTo(100 - palm.b);
    expect(yieldPercent(1000, palm)).toBe(0);
  });

  it('simulation moves toward equilibrium every year', () => {
    const s = simulate({ ECw: 6, crop: palm, LF: 0.1, startECe: 6 });
    const eq = equilibriumECe(6, 0.1);
    expect(s).toHaveLength(6);
    for (let i = 1; i < s.length; i++) {
      expect(Math.abs(s[i]!.ECe - eq)).toBeLessThan(Math.abs(s[i - 1]!.ECe - eq));
    }
  });

  it('recommended irrigation ends with less salt than low current leaching', () => {
    const r = compare({ ECw: 6, crop: palm, currentLF: 0.05 });
    expect(r.feasible).toBe(true);
    expect(r.recommended.at(-1)!.ECe).toBeLessThan(r.current.at(-1)!.ECe);
    expect(r.extraWaterPct).toBeGreaterThan(0);
  });

  it('no change recommended when current leaching is already enough', () => {
    const r = compare({ ECw: 2, crop: palm, currentLF: 0.2 });
    expect(r.alreadyOk).toBe(true);
    expect(r.extraWaterPct).toBeCloseTo(0);
  });

  it('flags water that is too salty even with maximum leaching', () => {
    const r = compare({ ECw: 15, crop: cropById('alfalfa'), currentLF: 0.1 });
    expect(r.feasible).toBe(false);
  });

  it('uses the given starting soil salinity', () => {
    expect(compare({ ECw: 6, crop: palm, currentLF: 0.1, startECe: 2 }).current[0]!.ECe).toBe(2);
  });

  it('atYear interpolates between years', () => {
    const s = simulate({ ECw: 6, crop: palm, LF: 0.1, startECe: 6 });
    expect(atYear(s, 0.5).ECe).toBeCloseTo((s[0]!.ECe + s[1]!.ECe) / 2);
    expect(atYear(s, 5).ECe).toBeCloseTo(s[5]!.ECe);
  });
});

describe('blending', () => {
  it('mixes as a weighted average and clamps the share', async () => {
    const { blendEC } = await import('./model');
    expect(blendEC(10, 1, 0.5)).toBeCloseTo(5.5);
    expect(blendEC(10, 1, 0)).toBe(10);
    expect(blendEC(10, 1, 2)).toBe(1);
  });

  it('finds the smallest share that keeps salt at the crop limit', async () => {
    const { blendEC, equilibriumECe, minBlendShare } = await import('./model');
    const f = minBlendShare(10, 0.5, 4, 0.1)!;
    expect(f).toBeGreaterThan(0);
    expect(f).toBeLessThan(1);
    expect(equilibriumECe(blendEC(10, 0.5, f), 0.1)).toBeCloseTo(4);
  });

  it('returns 0 when no blending is needed and null when it cannot help', async () => {
    const { minBlendShare } = await import('./model');
    expect(minBlendShare(1, 0.5, 4, 0.1)).toBe(0);
    expect(minBlendShare(10, 5, 4, 0.1)).toBeNull();
  });
});

describe('unit help', () => {
  it('converts TDS in mg/L to EC in dS/m (FAO 29 factor 640)', async () => {
    const { tdsToEC } = await import('./model');
    expect(tdsToEC(3200)).toBeCloseTo(5);
  });
});
