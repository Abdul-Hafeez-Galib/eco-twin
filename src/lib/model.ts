// Salt-balance model. Pure functions, no DOM. Formulas and sources: docs/MODEL.md
import type { Crop } from './crops';

/** Share of the gap to long-term salinity closed each year (assumption, see docs). */
export const RATE_K = 0.5;
/** Leaching beyond this share of applied water is not practical. */
export const MAX_LF = 0.5;
/** Relative salinity of the 4 depth layers, top to bottom. Averages to 1. */
export const LAYER_SHAPE = [0.6, 0.85, 1.15, 1.4] as const;

export interface YearState {
  year: number;
  /** Average root-zone salinity (ECe, dS/m). */
  ECe: number;
  layers: number[];
  /** Relative yield, 0-100. */
  yield: number;
}

/** Long-term average root-zone ECe for water salinity ECw and leaching fraction LF (Rhoades 1974). */
export function equilibriumECe(ECw: number, LF: number): number {
  return (ECw * (1 + LF)) / (5 * LF);
}

/** Leaching fraction that keeps root-zone ECe at threshold `a` (FAO 29). Null if impossible. */
export function leachingRequirement(ECw: number, a: number): number | null {
  const d = 5 * a - ECw;
  return d <= 0 ? null : ECw / d;
}

/** Relative yield (%) at a given root-zone ECe (Maas & Hoffman 1977). */
export function yieldPercent(ECe: number, crop: Pick<Crop, 'a' | 'b'>): number {
  if (ECe <= crop.a) return 100;
  return Math.max(0, 100 - crop.b * (ECe - crop.a));
}

export function simulate(p: { ECw: number; crop: Crop; LF: number; startECe: number; years?: number; k?: number }): YearState[] {
  const { ECw, crop, LF, startECe, years = 5, k = RATE_K } = p;
  const eq = equilibriumECe(ECw, LF);
  const out: YearState[] = [];
  let e = startECe;
  for (let year = 0; year <= years; year++) {
    out.push({ year, ECe: e, layers: LAYER_SHAPE.map((s) => e * s), yield: yieldPercent(e, crop) });
    e += k * (eq - e);
  }
  return out;
}

export interface Comparison {
  startECe: number;
  lr: number | null;
  feasible: boolean;
  alreadyOk: boolean;
  recommendedLF: number;
  /** Extra water vs current practice, in percent. */
  extraWaterPct: number;
  current: YearState[];
  recommended: YearState[];
}

export function compare(p: { ECw: number; crop: Crop; currentLF: number; startECe?: number | null; years?: number }): Comparison {
  const { ECw, crop, currentLF, years = 5 } = p;
  const start = p.startECe != null && Number.isFinite(p.startECe) && p.startECe >= 0 ? p.startECe : ECw;
  const lr = leachingRequirement(ECw, crop.a);
  const feasible = lr !== null && lr <= MAX_LF;
  const alreadyOk = feasible && currentLF >= (lr as number);
  const recommendedLF = alreadyOk ? currentLF : feasible ? (lr as number) : MAX_LF;
  const extraWaterPct = Math.max(0, ((1 - currentLF) / (1 - recommendedLF) - 1) * 100);
  return {
    startECe: start,
    lr,
    feasible,
    alreadyOk,
    recommendedLF,
    extraWaterPct,
    current: simulate({ ECw, crop, LF: currentLF, startECe: start, years }),
    recommended: simulate({ ECw, crop, LF: recommendedLF, startECe: start, years }),
  };
}

/** State at a fractional year, for smooth animation. */
export function atYear(series: YearState[], t: number): YearState {
  const last = series.length - 1;
  const i = Math.max(0, Math.min(last, Math.floor(t)));
  const j = Math.min(last, i + 1);
  const f = Math.min(1, Math.max(0, t - i));
  const a = series[i]!;
  const b = series[j]!;
  const lerp = (x: number, y: number) => x + (y - x) * f;
  return {
    year: t,
    ECe: lerp(a.ECe, b.ECe),
    yield: lerp(a.yield, b.yield),
    layers: a.layers.map((v, n) => lerp(v, b.layers[n]!)),
  };
}

/** Salinity of two waters mixed, `share` (0-1) of the second (FAO 29: blending is close to a weighted average). */
export function blendEC(ec1: number, ec2: number, share: number): number {
  const f = Math.min(1, Math.max(0, share));
  return ec1 * (1 - f) + ec2 * f;
}

/**
 * Smallest share (0-1) of the second water that keeps root-zone salt at the crop's limit `a`
 * with the current leaching fraction. 0 if no blending is needed, null if even pure second water is too salty.
 */
export function minBlendShare(ec1: number, ec2: number, a: number, LF: number): number | null {
  const target = (5 * a * LF) / (1 + LF); // the water EC whose equilibrium ECe equals a
  if (ec1 <= target) return 0;
  if (ec2 >= target) return null;
  return (ec1 - target) / (ec1 - ec2);
}

/** Convert a water test's TDS (mg/L, also written ppm) to EC in dS/m. FAO 29: TDS ≈ 640 × EC. */
export function tdsToEC(tds: number): number {
  return tds / 640;
}
