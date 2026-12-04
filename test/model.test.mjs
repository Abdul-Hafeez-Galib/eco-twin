import { test } from 'node:test';
import assert from 'node:assert/strict';
import { equilibriumECe, leachingRequirement, yieldPercent, simulate, compare, atYear } from '../js/model.js';
import { cropById } from '../js/crops.js';

const close = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);
const palm = cropById('date_palm');

test('equilibrium ECe at 15% leaching is about 1.5x water EC (FAO 29 rule of thumb)', () => {
  close(equilibriumECe(4, 0.15) / 4, 1.15 / 0.75);
});

test('leaching requirement brings equilibrium exactly to the crop threshold', () => {
  const lr = leachingRequirement(4, palm.a);
  close(lr, 0.25);
  close(equilibriumECe(4, lr), palm.a);
});

test('leaching requirement is impossible when water is too salty', () => {
  assert.equal(leachingRequirement(20, palm.a), null);
});

test('yield is 100% at or below threshold and falls by b per dS/m above it', () => {
  assert.equal(yieldPercent(palm.a, palm), 100);
  close(yieldPercent(palm.a + 1, palm), 100 - palm.b);
  assert.equal(yieldPercent(1000, palm), 0);
});

test('simulation moves toward equilibrium every year', () => {
  const s = simulate({ ECw: 6, crop: palm, LF: 0.1, startECe: 6 });
  const eq = equilibriumECe(6, 0.1);
  assert.equal(s.length, 6);
  for (let i = 1; i < s.length; i++) assert.ok(Math.abs(s[i].ECe - eq) < Math.abs(s[i - 1].ECe - eq));
});

test('recommended irrigation ends with less salt than low current leaching', () => {
  const r = compare({ ECw: 6, crop: palm, currentLF: 0.05 });
  assert.ok(r.feasible);
  assert.ok(r.recommended.at(-1).ECe < r.current.at(-1).ECe);
  assert.ok(r.extraWaterPct > 0);
});

test('no change recommended when current leaching is already enough', () => {
  const r = compare({ ECw: 2, crop: palm, currentLF: 0.2 });
  assert.ok(r.alreadyOk);
  close(r.extraWaterPct, 0);
});

test('atYear interpolates between years', () => {
  const s = simulate({ ECw: 6, crop: palm, LF: 0.1, startECe: 6 });
  close(atYear(s, 0.5).ECe, (s[0].ECe + s[1].ECe) / 2);
  close(atYear(s, 5).ECe, s[5].ECe);
});
