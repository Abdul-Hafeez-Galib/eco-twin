import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nContext, type I18n, type Vars } from './useI18n';
import { STRINGS, type Lang, type StringKey } from './strings';
import { storage } from '../lib/storage';

import { UAE_TZ } from '../lib/time';

const LOCALE: Record<Lang, string> = { en: 'en-GB', ar: 'ar-AE' };

function initialLang(): Lang {
  const saved = storage.get('lang');
  if (saved === 'en' || saved === 'ar') return saved;
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = dir;
    document.title = `${STRINGS[lang].appName} · ${STRINGS[lang].appRegion}`;
  }, [lang, dir]);

  const setLang = useCallback((l: Lang) => {
    storage.set('lang', l);
    setLangState(l);
  }, []);

  const value = useMemo<I18n>(() => {
    const locale = LOCALE[lang];
    const num = (n: number, digits = 0) =>
      n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const t = (key: StringKey, vars: Vars = {}) =>
      STRINGS[lang][key].replace(/\{(\w+)\}/g, (_, k: string) => {
        const v = vars[k];
        return v === undefined ? '' : typeof v === 'number' ? num(v) : v;
      });
    const date = (iso: string, withTime = false) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleString(locale, withTime
        ? { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: UAE_TZ }
        : { day: 'numeric', month: 'short', year: 'numeric', timeZone: UAE_TZ });
    };
    return { lang, dir, setLang, t, num, date };
  }, [lang, dir, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

