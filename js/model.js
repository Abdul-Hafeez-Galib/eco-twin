// Salt-balance model. Pure functions, no DOM. Formulas and sources: docs/MODEL.md

export const RATE_K = 0.5; // share of the gap to equilibrium closed each year (assumption)
export const MAX_LF = 0.5; // leaching beyond this is not practical
export const LAYER_SHAPE = [0.6, 0.85, 1.15, 1.4]; // top -> bottom, averages to 1.0

// Long-term average root-zone ECe for a given water EC and leaching fraction.
export function equilibriumECe(ECw, LF) {
  return (ECw * (1 + LF)) / (5 * LF);
}

// Leaching fraction needed to keep root-zone ECe at threshold a. null if impossible.
export function leachingRequirement(ECw, a) {
  const d = 5 * a - ECw;
  if (d <= 0) return null;
  return ECw / d;
}

// Relative yield (%) at a given root-zone ECe.
export function yieldPercent(ECe, crop) {
  if (ECe <= crop.a) return 100;
  return Math.max(0, 100 - crop.b * (ECe - crop.a));
}

// Year-by-year root-zone ECe, from year 0 to `years`.
export function simulate({ ECw, crop, LF, startECe, years = 5, k = RATE_K }) {
  const eq = equilibriumECe(ECw, LF);
  const out = [];
  let e = startECe;
  for (let year = 0; year <= years; year++) {
    out.push({ year, ECe: e, layers: LAYER_SHAPE.map((s) => e * s), yield: yieldPercent(e, crop) });
    e = e + k * (eq - e);
  }
  return out;
}

// Current practice vs recommended irrigation.
export function compare({ ECw, crop, currentLF, startECe, years = 5 }) {
  const start = Number.isFinite(startECe) && startECe >= 0 ? startECe : ECw;
  const lr = leachingRequirement(ECw, crop.a);
  const feasible = lr !== null && lr <= MAX_LF;
  const alreadyOk = feasible && currentLF >= lr;
  const recommendedLF = alreadyOk ? currentLF : feasible ? lr : MAX_LF;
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

// Value at a fractional year, for smooth animation.
export function atYear(series, t) {
  const i = Math.max(0, Math.min(series.length - 1, Math.floor(t)));
  const j = Math.min(series.length - 1, i + 1);
  const f = Math.min(1, Math.max(0, t - i));
  const lerp = (x, y) => x + (y - x) * f;
  return {
    year: t,
    ECe: lerp(series[i].ECe, series[j].ECe),
    yield: lerp(series[i].yield, series[j].yield),
    layers: series[i].layers.map((v, n) => lerp(v, series[j].layers[n])),
  };
}
