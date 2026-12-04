import { useState } from 'react';
import { Droplets, Lightbulb, Megaphone, PlayCircle } from 'lucide-react';
import { Sheet } from '../../components/ui';
import { useI18n } from '../../i18n/useI18n';
import type { StringKey } from '../../i18n/strings';
import { go } from '../../lib/route';

const STEPS: { Icon: typeof Droplets; title: StringKey; body: StringKey }[] = [
  { Icon: Droplets, title: 'intro1Title', body: 'intro1' },
  { Icon: PlayCircle, title: 'intro2Title', body: 'intro2' },
  { Icon: Lightbulb, title: 'intro3Title', body: 'intro3' },
];

/** Short welcome shown on the first visit, and again from the About panel. */
export function IntroSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, num } = useI18n();
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const { Icon, title, body } = STEPS[step]!;

  const close = () => {
    onClose();
    setStep(0);
  };
  const start = () => {
    close();
    go('farm');
  };

  return (
    <Sheet open={open} onClose={close} title={t('introTitle')} closeLabel={t('skip')}>
      <p className="text-sm text-muted">{t('introLead')}</p>

      <div className="mt-5 rounded-2xl bg-brand-soft/60 p-5 text-center" aria-live="polite">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand text-white dark:text-bg">
          <Icon className="size-7" />
        </span>
        <p className="mt-3 text-xs font-semibold text-brand">{t('introStep', { n: num(step + 1) })}</p>
        <h3 className="mt-1 text-lg font-bold">{t(title)}</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">{t(body)}</p>
      </div>

      <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
        {STEPS.map((_, i) => (
          <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-brand' : 'w-1.5 bg-line'}`} />
        ))}
      </div>

      {last && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-bg px-3 py-2.5 text-sm text-muted">
          <Megaphone className="mt-0.5 size-4 shrink-0 text-brand" /> {t('introAlso')}
        </p>
      )}

      <div className="mt-5 flex gap-2">
        {step > 0 ? (
          <button type="button" className="btn-ghost flex-1" onClick={() => setStep(step - 1)}>
            {t('back')}
          </button>
        ) : (
          <button type="button" className="btn-ghost flex-1" onClick={close}>
            {t('skip')}
          </button>
        )}
        <button type="button" className="btn-primary flex-[2]" onClick={() => (last ? start() : setStep(step + 1))}>
          {last ? t('introStart') : t('next')}
        </button>
      </div>
    </Sheet>
  );
}
