import { ExternalLink, FlaskConical, Github, MessageSquareHeart, PlayCircle, ShieldCheck, Star } from 'lucide-react';
import { Sheet } from '../../components/ui';
import { useI18n } from '../../i18n/useI18n';
import { useData } from '../../lib/data';
import { InstallCard } from '../../components/InstallCard';

/** The full model write-up (docs/MODEL.md), published with the app at build time. */
export const MODEL_URL = `${import.meta.env.BASE_URL}model.html`;

export function AboutSheet({ open, onClose, onFeedback, onIntro }: { open: boolean; onClose: () => void; onFeedback: () => void; onIntro: () => void }) {
  const { t, num } = useI18n();
  const { feedback } = useData();
  const items = [
    { Icon: FlaskConical, title: t('aboutModelTitle'), body: t('aboutModel') },
    { Icon: ShieldCheck, title: t('aboutPrivacyTitle'), body: t('aboutPrivacy') },
    { Icon: Github, title: t('aboutOpenTitle'), body: t('aboutOpen') },
  ];
  return (
    <Sheet open={open} onClose={onClose} title={t('aboutTitle')} closeLabel={t('close')}>
      <p className="text-[15px] leading-relaxed">{t('aboutWhat')}</p>
      {feedback && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1.5 text-xs font-semibold">
          <Star className="size-3.5 fill-accent text-accent" />
          {t('testedBy', { n: num(feedback.responses), avg: num(feedback.avg, 1) })}
        </p>
      )}
      <InstallCard className="mt-4" />
      <ul className="mt-5 space-y-4">
        {items.map(({ Icon, title, body }) => (
          <li key={title} className="flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
              <Icon className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold">{title}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onFeedback} className="btn-primary mt-6 w-full">
        <MessageSquareHeart className="size-4" /> {t('feedbackTitle')}
      </button>
      <button type="button" onClick={onIntro} className="btn-soft mt-3 w-full">
        <PlayCircle className="size-4" /> {t('introAgain')}
      </button>
      <a href={MODEL_URL} target="_blank" rel="noopener noreferrer" className="btn-soft mt-3 w-full">
        {t('viewSource')} <ExternalLink className="size-4" />
      </a>
      <p className="mt-4 text-center text-xs text-muted">{t('aboutTeam')}</p>
    </Sheet>
  );
}
