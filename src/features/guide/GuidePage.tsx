import { Car, Fish, Megaphone, Tent, Waves } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { StringKey } from '../../i18n/strings';
import { go } from '../../lib/route';
import type { Category } from '../../lib/types';
import { Card, SectionTitle } from '../../components/ui';

const SECTIONS: { title: StringKey; Icon: typeof Car; tips: StringKey[]; report: Category; tint: string }[] = [
  { title: 'guideDesert', Icon: Car, tips: ['d1', 'd2', 'd3', 'd4'], report: 'offroad', tint: 'from-[#e9d6b1] to-[#f6ecd8] dark:from-[#3a2f1f] dark:to-[#221c14]' },
  { title: 'guideCoast', Icon: Fish, tips: ['c1', 'c2', 'c3', 'c4'], report: 'marine', tint: 'from-[#cfe7ea] to-[#eaf5f4] dark:from-[#16343a] dark:to-[#132225]' },
  { title: 'guideCamp', Icon: Tent, tips: ['k1', 'k2', 'k3', 'k4'], report: 'litter', tint: 'from-[#dbead8] to-[#eff6ec] dark:from-[#1f3322] dark:to-[#162117]' },
];

export default function GuidePage() {
  const { t } = useI18n();
  return (
    <div>
      <SectionTitle icon={<Waves className="size-5" />} title={t('guideTitle')} intro={t('guideIntro')} />
      <div className="grid gap-5 md:grid-cols-3">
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
    </div>
  );
}
