import { Car, ExternalLink, Sun, Fish, Leaf, Megaphone, Mountain, Phone, ShieldCheck, Sprout, Tent, Waves } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { useI18n } from '../../i18n/useI18n';
import type { StringKey } from '../../i18n/strings';
import { go } from '../../lib/route';
import type { Category } from '../../lib/types';
import { Card, SectionTitle } from '../../components/ui';
import { HEAT_SOURCES, HEAT_TIPS, NATURE_FACTS, PROTECTED_AREAS, PROTECTED_AREAS_SOURCE } from '../../lib/contacts';
import { ContactList } from '../../components/ContactList';

// The satellite map loads its map library only when this page opens.
const SpaceMap = lazy(() => import('./SpaceMap'));

const SECTIONS: { title: StringKey; Icon: typeof Car; tips: StringKey[]; report: Category; tint: string }[] = [
  { title: 'guideDesert', Icon: Car, tips: ['d1', 'd2', 'd3', 'd4'], report: 'offroad', tint: 'from-[#e9d6b1] to-[#f6ecd8] dark:from-[#3a2f1f] dark:to-[#221c14]' },
  { title: 'guideCoast', Icon: Fish, tips: ['c1', 'c2', 'c3', 'c4'], report: 'marine', tint: 'from-[#cfe7ea] to-[#eaf5f4] dark:from-[#16343a] dark:to-[#132225]' },
  { title: 'guideMangroves', Icon: Sprout, tips: ['m1', 'm2', 'm3', 'm4'], report: 'mangrove', tint: 'from-[#cfe6d6] to-[#e8f4ee] dark:from-[#17352a] dark:to-[#12231c]' },
  { title: 'guideCamp', Icon: Tent, tips: ['k1', 'k2', 'k3', 'k4'], report: 'litter', tint: 'from-[#dbead8] to-[#eff6ec] dark:from-[#1f3322] dark:to-[#162117]' },
];

export default function GuidePage() {
  const { t } = useI18n();
  return (
    <div>
      <SectionTitle icon={<Waves className="size-5" />} title={t('guideTitle')} intro={t('guideIntro')} />
      <div className="mb-6">
        <Suspense fallback={<div className="card h-[30rem] animate-pulse" aria-hidden="true" />}>
          <SpaceMap />
        </Suspense>
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {SECTIONS.map(({ title, Icon, tips, report, tint }) => (
          <Card key={title} className="flex flex-col overflow-hidden">
            <div className={`flex items-center gap-3 bg-gradient-to-br px-5 py-5 ${tint}`}>
              <span className="grid size-11 place-items-center rounded-2xl bg-card/80 text-brand shadow-card">
                <Icon className="size-5" />
              </span>
              <h2 className="text-lg font-bold">{t(title)}</h2>
            </div>
            <ol className="flex-1 space-y-3 p-5">
              {tips.map((k, i) => (
                <li key={k} className="flex gap-3 text-[15px] leading-relaxed">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand">{i + 1}</span>
                  {t(k)}
                </li>
              ))}
            </ol>
            <div className="border-t border-line p-4">
              <button type="button" className="btn-soft w-full" onClick={() => go('report', { cat: report })}>
                <Megaphone className="size-4" /> {t('reportHere')}
              </button>
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-center text-xs leading-relaxed text-muted">{t('guideSource')}</p>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Phone className="size-5 text-brand" /> {t('contactsTitle')}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t('contactsIntro')}</p>
          <ContactList />
          <p className="mt-3 text-xs text-muted">{t('contactsSource')}</p>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Leaf className="size-5 text-brand" /> {t('natureTitle')}
          </h2>
          <ul className="mt-3 space-y-4">
            {NATURE_FACTS.map((f) => (
              <li key={f.text} className="text-[15px] leading-relaxed">
                {t(f.text)}{' '}
                <a href={f.source} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-brand hover:underline">
                  {t('sourceLabel')}: <span dir="ltr">{f.host}</span> <ExternalLink className="size-3" />
                </a>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-5 p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ShieldCheck className="size-5 text-brand" /> {t('paTitle')}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{t('paIntro')}</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROTECTED_AREAS.map((a) => {
            const Icon = a.sea ? Waves : Mountain;
            return (
              <li key={a.name} className="flex gap-3 rounded-xl border border-line bg-bg p-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${a.sea ? 'bg-[#d8ecee] text-[#1f5d66] dark:bg-[#16343a] dark:text-[#9fd3da]' : 'bg-[#efe2c8] text-[#7a5a22] dark:bg-[#3a2f1f] dark:text-[#e3c48f]'}`}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{t(a.name)}</span>
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">{t(a.sea ? 'paSea' : 'paLand')}</span>
                  <span className="mt-1 block text-sm leading-snug">{t(a.what)}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <a href={PROTECTED_AREAS_SOURCE} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
          {t('sourceLabel')}: <span dir="ltr">EAD</span> <ExternalLink className="size-3" />
        </a>
      </Card>

      <Card className="mt-5 p-5">
        <h3 className="flex items-center gap-2 font-bold">
          <Sun className="size-5 text-accent" /> {t('heatTitle')}
        </h3>
        <ul className="mt-3 space-y-2.5">
          {HEAT_TIPS.map((k) => (
            <li key={k} className="flex gap-2 text-sm leading-relaxed">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
              {t(k)}
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {HEAT_SOURCES.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              {t('sourceLabel')}: <span dir="ltr">{s.host}</span> <ExternalLink className="size-3" />
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
}

