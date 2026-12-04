import { createContext, useContext } from 'react';
import type { Lang, StringKey } from './strings';

export type Vars = Record<string, string | number>;

export interface I18n {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Vars) => string;
  /** Number in the current language's format. */
  num: (n: number, digits?: number) => string;
  /** Short date in the current language's format. */
  date: (iso: string, withTime?: boolean) => string;
}

export const I18nContext = createContext<I18n | null>(null);

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
