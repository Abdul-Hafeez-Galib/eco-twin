import { ExternalLink, FlaskConical, Github, ShieldCheck } from 'lucide-react';
import { Sheet } from '../../components/ui';
import { useI18n } from '../../i18n/useI18n';

export const REPO_URL = 'https://github.com/Abdul-Hafeez-Galib/eco-twin';

export function AboutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const items = [
    { Icon: FlaskConical, title: t('aboutModelTitle'), body: t('aboutModel') },
    { Icon: ShieldCheck, title: t('aboutPrivacyTitle'), body: t('aboutPrivacy') },
    { Icon: Github, title: t('aboutOpenTitle'), body: t('aboutOpen') },
  ];
  return (
    <Sheet open={open} onClose={onClose} title={t('aboutTitle')} closeLabel={t('close')}>
      <p className="text-[15px] leading-relaxed">{t('aboutWhat')}</p>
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
      <a href={`${REPO_URL}/blob/main/docs/MODEL.md`} target="_blank" rel="noopener noreferrer" className="btn-soft mt-6 w-full">
        {t('viewSource')} <ExternalLink className="size-4" />
      </a>
      <p className="mt-4 text-center text-xs text-muted">{t('aboutTeam')}</p>
    </Sheet>
  );
}
