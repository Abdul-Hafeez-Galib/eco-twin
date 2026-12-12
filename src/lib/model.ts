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

/**
 * FAO 29 Table 3 (Ayers & Westcot 1985, also FAO 61 Annex 4 Table A4.1): concentration factor X for predicting
 * long-term average root-zone salinity, ECe = ECw × X, at each leaching fraction (40-30-20-10 water uptake).
 */
export const FAO_TABLE_3: readonly (readonly [lf: number, x: number])[] = [
  [0.05, 3.2],
  [0.1, 2.1],
  [0.15, 1.6],
  [0.2, 1.3],
  [0.25, 1.2],
  [0.3, 1.0],
  [0.4, 0.9],
  [0.5, 0.8],
  [0.6, 0.7],
  [0.7, 0.6],
  [0.8, 0.6],
];

/** Concentration factor X for any leaching fraction: linear between Table 3 rows, held at the table's ends. */
export function concentrationFactor(LF: number): number {
  const t = FAO_TABLE_3;
  if (LF <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [l1, x1] = t[i]!;
    if (LF <= l1) {
      const [l0, x0] = t[i - 1]!;
      return x0 + ((x1 - x0) * (LF - l0)) / (l1 - l0);
    }
  }
  return t[t.length - 1]![1];
}

/** Long-term average root-zone ECe for water salinity ECw and leaching fraction LF (FAO 29, eq. 8 with Table 3). */
export function equilibriumECe(ECw: number, LF: number): number {
  return ECw * concentrationFactor(LF);
}

/**
 * Leaching fraction at which FAO 29 Table 3 predicts root-zone ECe equal to the crop threshold `a`.
 * Returns the table's smallest value (0.05) when even that is enough, and null when more than MAX_LF is needed.
 */
export function leachingRequirement(ECw: number, a: number): number | null {
  if (ECw <= 0) return FAO_TABLE_3[0]![0];
  const x = a / ECw; // the concentration factor we can afford
  const t = FAO_TABLE_3;
  if (x >= t[0]![1]) return t[0]![0];
  if (x < concentrationFactor(MAX_LF)) return null;
  for (let i = 1; i < t.length; i++) {
    const [l1, x1] = t[i]!;
    const [l0, x0] = t[i - 1]!;
    if (x >= x1) return l0 + ((l1 - l0) * (x0 - x)) / (x0 - x1);
  }
  return null;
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

/** Salinity of two waters mixed, `share` (0-1) of the second (FAO 29 treats a blend as a weighted average; see its Example 5). */
export function blendEC(ec1: number, ec2: number, share: number): number {
  const f = Math.min(1, Math.max(0, share));
  return ec1 * (1 - f) + ec2 * f;
}

/**
 * Smallest share (0-1) of the second water that keeps root-zone salt at the crop's limit `a`
 * with the current leaching fraction. 0 if no blending is needed, null if even pure second water is too salty.
 */
export function minBlendShare(ec1: number, ec2: number, a: number, LF: number): number | null {
  const target = a / concentrationFactor(LF); // the water EC whose long-term ECe equals a
  if (ec1 <= target) return 0;
  if (ec2 >= target) return null;
  return (ec1 - target) / (ec1 - ec2);
}

/** Convert a water test's TDS (mg/L, also written ppm) to EC in dS/m. FAO 29: TDS ≈ 640 × EC. */
export function tdsToEC(tds: number): number {
  return tds / 640;
}

export type MeterUnit = 'us' | 'ms' | 'tds';

/** Convert a meter or lab reading to EC in dS/m. FAO 29: 1 dS/m = 1 mS/cm = 1000 µS/cm; TDS ≈ 640 × EC. */
export function readingToEC(value: number, unit: MeterUnit): number {
  if (unit === 'us') return value / 1000;
  if (unit === 'ms') return value;
  return tdsToEC(value);
}

export interface CropFit {
  crop: Crop;
  /** Yield after the last simulated year with the current watering, 0-100. */
  current: number;
  /** Yield after the last simulated year with the recommended watering, 0-100. */
  recommended: number;
}

/**
 * "What can I grow with this water?": every crop's expected yield after `years` with the current watering and
 * with the recommended watering, best first (by recommended, then current).
 */
export function rankCrops(p: { ECw: number; crops: readonly Crop[]; currentLF: number; startECe?: number | null; years?: number }): CropFit[] {
  return p.crops
    .map((crop) => {
      const r = compare({ ECw: p.ECw, crop, currentLF: p.currentLF, startECe: p.startECe, years: p.years });
      return { crop, current: r.current.at(-1)!.yield, recommended: r.recommended.at(-1)!.yield };
    })
    .sort((x, y) => y.recommended - x.recommended || y.current - x.current);
}

/**
 * Extra water in litres per day, from the person's own current daily amount and the extra share the model
 * recommends. Returns null for an empty, negative or non-numeric amount.
 */
export function extraLitres(currentLitres: number, extraWaterPct: number): number | null {
  if (!Number.isFinite(currentLitres) || currentLitres <= 0 || !Number.isFinite(extraWaterPct)) return null;
  return (currentLitres * Math.max(0, extraWaterPct)) / 100;
}
