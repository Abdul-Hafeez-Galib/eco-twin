import { useState, type ReactNode } from 'react';
import { Info, Languages, Megaphone, MessageSquareHeart, Sprout, Users, Waves, WifiOff } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n/useI18n';
import type { StringKey } from '../i18n/strings';
import { go, useRoute, type Tab } from '../lib/route';
import { useData } from '../lib/data';
import { AboutSheet } from '../features/about/AboutSheet';
import { FeedbackSheet } from '../features/feedback/FeedbackSheet';
import { IntroSheet } from '../features/intro/IntroSheet';
import { storage } from '../lib/storage';

const NAV: { tab: Tab; label: StringKey; short: StringKey; Icon: typeof Sprout }[] = [
  { tab: 'farm', label: 'tabFarm', short: 'tabFarm', Icon: Sprout },
  { tab: 'report', label: 'tabReports', short: 'tabReports', Icon: Megaphone },
  { tab: 'cleanups', label: 'tabCleanups', short: 'tabCleanups', Icon: Users },
  { tab: 'guide', label: 'tabGuide', short: 'tabGuideShort', Icon: Waves },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { tab } = useRoute();
  const { online } = useData();
  const [about, setAbout] = useState(false);
  const [feedback, setFeedback] = useState(false);
  // First visit: a short welcome, but not when someone opens a shared link to a specific place.
  const [intro, setIntro] = useState(() => !storage.getJSON<boolean>('intro.v1', false) && tab === 'farm');
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();

  return (
    <div className="min-h-dvh pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-30 print:hidden border-b border-line/70 bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <a href="#/farm" className="flex min-w-0 items-center gap-2.5" aria-label={t('appName')}>
            <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="size-9 shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-base font-extrabold tracking-tight">{t('appName')}</div>
              <div className="truncate text-xs text-muted">{t('appRegion')}</div>
            </div>
          </a>

          <nav className="ms-6 hidden gap-1 md:flex" aria-label={t('mainNav')}>
            {NAV.map(({ tab: id, label, Icon }) => (
              <a
                key={id}
                href={`#/${id}`}
                aria-current={tab === id ? 'page' : undefined}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
                  tab === id ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon className="size-4" />
                {t(label)}
              </a>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              aria-label={t('switchLangLabel')}
              lang={lang === 'ar' ? 'en' : 'ar'}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-sm font-semibold"
            >
              <Languages className="size-4 text-brand" />
              {t('switchLang')}
            </button>
            <button
              type="button"
              onClick={() => setFeedback(true)}
              aria-label={t('feedback')}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-sm font-semibold max-sm:w-10 max-sm:justify-center max-sm:px-0"
            >
              <MessageSquareHeart className="size-4 text-brand" />
              <span className="max-sm:sr-only">{t('feedback')}</span>
            </button>
            <button type="button" onClick={() => setAbout(true)} aria-label={t('about')} className="grid size-10 place-items-center rounded-full border border-line bg-card">
              <Info className="size-4 text-brand" />
            </button>
          </div>
        </div>

        {!online && (
          <div role="status" className="flex items-center justify-center gap-2 bg-accent/15 px-4 py-2 text-center text-xs font-semibold text-ink">
            <WifiOff className="size-4 shrink-0" /> {t('offline')}
          </div>
        )}
        {needRefresh && (
          <div role="status" className="flex items-center justify-center gap-3 bg-brand-soft px-4 py-2 text-xs font-semibold text-brand">
            {t('updateReady')}
            <button type="button" className="rounded-full bg-brand px-3 py-1 text-white dark:text-bg" onClick={() => updateServiceWorker(true)}>
              {t('reload')}
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">{children}</main>

      <nav
        aria-label={t('mainNav')}
        className="fixed inset-x-0 bottom-0 z-30 print:hidden border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4">
          {NAV.map(({ tab: id, short, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${active ? 'text-brand' : 'text-muted'}`}
              >
                <span className={`grid h-7 w-12 place-items-center rounded-full transition ${active ? 'bg-brand-soft' : ''}`}>
                  <Icon className="size-5" />
                </span>
                {t(short)}
              </button>
            );
          })}
        </div>
      </nav>

      <AboutSheet
        open={about}
        onClose={() => setAbout(false)}
        onFeedback={() => {
          setAbout(false);
          setFeedback(true);
        }}
        onIntro={() => {
          setAbout(false);
          setIntro(true);
        }}
      />
      <FeedbackSheet open={feedback} onClose={() => setFeedback(false)} />
      <IntroSheet
        open={intro}
        onClose={() => {
          setIntro(false);
          storage.setJSON('intro.v1', true);
        }}
      />
    </div>
  );
}
