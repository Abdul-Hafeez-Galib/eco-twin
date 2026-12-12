import type { Category } from './types';
import { mapsLink } from './places';
import type { Point } from './cluster';

// After a report: who can act on it now. Numbers come from src/lib/contacts.ts (official, cited).
// The app never calls or messages anyone itself: the person taps to call or chooses where to share.
export const ALERT_CONTACTS: Partial<Record<Category, string[]>> = {
  oil: ['800555', '996'],
  marine: ['800555', '996'],
  wildlife: ['800555'],
  mangrove: ['800555'],
  carcass: ['800555'],
  dumping: ['800555', '+97128988888'],
};

/** "24.28650, 53.25940": what to read out on the phone. */
export const coordsText = (p: Point) => `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;

/** Text and map link for sharing a report with a group or an authority. */
export function alertShare(p: Point, what: string, near: string): { text: string; url: string } {
  return { text: `${what} · ${near} (${coordsText(p)})`, url: mapsLink(p) };
}
