import { Download, Share } from 'lucide-react';
import { useI18n } from '../i18n/useI18n';
import { promptInstall, useInstall } from '../lib/install';

/** Offers "Add to home screen" where the phone allows it; hidden once installed or where it can't be offered. */
export function InstallCard({ className = '' }: { className?: string }) {
  const { t } = useI18n();
  const state = useInstall();
  if (state === 'installed' || state === 'none') return null;
  return (
    <div className={`flex items-center gap-3 rounded-2xl border border-line bg-brand-soft/60 p-4 ${className}`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
        {state === 'ios' ? <Share className="size-5" /> : <Download className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{t('installTitle')}</p>
        <p className="text-xs leading-snug text-muted">{state === 'ios' ? t('installIOS') : t('installText')}</p>
      </div>
      {state === 'prompt' && (
        <button type="button" onClick={() => void promptInstall()} className="btn-primary shrink-0 px-4">
          {t('installButton')}
        </button>
      )}
    </div>
  );
}
