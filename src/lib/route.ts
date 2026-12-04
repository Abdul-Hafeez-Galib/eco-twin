// Hash routing: #/farm, #/report?cat=offroad, #/report?at=23.6,53.7, #/cleanups, #/guide
// Hash URLs work on any static host and can be shared as links.
import { useSyncExternalStore } from 'react';

export const TABS = ['farm', 'report', 'cleanups', 'guide', 'admin'] as const;
export type Tab = (typeof TABS)[number];

export interface Route {
  tab: Tab;
  params: URLSearchParams;
}

function parse(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const tab = (TABS as readonly string[]).includes(path) ? (path as Tab) : 'farm';
  return { tab, params: new URLSearchParams(query) };
}

let current = parse(typeof location === 'undefined' ? '' : location.hash);
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    current = parse(location.hash);
    listeners.forEach((l) => l());
  });
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

export function go(tab: Tab, params?: Record<string, string>) {
  const q = params ? `?${new URLSearchParams(params).toString()}` : '';
  location.hash = `/${tab}${q}`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Absolute link to a tab, for sharing. */
export function linkTo(tab: Tab, params?: Record<string, string>): string {
  const q = params ? `?${new URLSearchParams(params).toString()}` : '';
  return `${location.origin}${location.pathname}#/${tab}${q}`;
}
