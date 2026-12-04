import { useState, type FormEvent, type ReactNode } from 'react';
import { CheckCircle2, Send, Star } from 'lucide-react';
import { Sheet } from '../../components/ui';
import { useI18n } from '../../i18n/useI18n';
import type { StringKey } from '../../i18n/strings';
import { sendFeedback, type Feedback, type FeedbackResult } from '../../lib/data';
import { storage } from '../../lib/storage';

const ROLES: Feedback['role'][] = ['farmer', 'resident', 'visitor', 'other'];
const PARTS: { id: NonNullable<Feedback['best']>; label: StringKey }[] = [
  { id: 'farm', label: 'tabFarm' },
  { id: 'report', label: 'tabReports' },
  { id: 'cleanups', label: 'tabCleanups' },
  { id: 'guide', label: 'tabGuide' },
];
const CHANGE: NonNullable<Feedback['willChange']>[] = ['yes', 'maybe', 'no'];

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
        active ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-bg hover:border-brand/50'
      }`}
    >
      {children}
    </button>
  );
}

export function FeedbackSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, num, lang } = useI18n();
  const [role, setRole] = useState<Feedback['role']>('resident');
  const [rating, setRating] = useState(0);
  const [best, setBest] = useState<Feedback['best']>(null);
  const [willChange, setWillChange] = useState<Feedback['willChange']>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<FeedbackResult | 'needRating' | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) return setMsg('needRating');
    setBusy(true);
    const r = await sendFeedback({ role, rating, best, willChange, comment, lang });
    setBusy(false);
    setMsg(r);
    if (r === 'sent' || r === 'already') {
      storage.setJSON('feedback.v1', true);
      setRating(0);
      setBest(null);
      setWillChange(null);
      setComment('');
    }
  };

  const msgs = {
    sent: { key: 'fbThanks', tone: 'bg-good/10 text-good' },
    fail: { key: 'fbFail', tone: 'bg-bad/10 text-bad' },
    already: { key: 'fbAlready', tone: 'bg-good/10 text-good' },
    busy: { key: 'fbBusy', tone: 'bg-accent/15 text-ink' },
    local: { key: 'fbDemo', tone: 'bg-accent/15 text-ink' },
    needRating: { key: 'fbNeedRating', tone: 'bg-bad/10 text-bad' },
  } as const;

  return (
    <Sheet open={open} onClose={onClose} title={t('feedbackTitle')} closeLabel={t('close')}>
      <form onSubmit={onSubmit} noValidate>
        <p className="text-sm text-muted">{t('feedbackIntro')}</p>

        <fieldset className="mt-4">
          <legend className="label">{t('fbRole')}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ROLES.map((r) => (
              <Choice key={r} active={role === r} onClick={() => setRole(r)}>
                {t(`role_${r}` as StringKey)}
              </Choice>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="label">{t('fbRating')}</legend>
          <div className="flex gap-1.5" role="radiogroup" aria-label={t('fbRating')}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={t('fbRatingN', { n })}
                onClick={() => {
                  setRating(n);
                  if (msg === 'needRating') setMsg(null);
                }}
                className="grid size-11 place-items-center rounded-xl border border-line bg-bg transition hover:border-accent"
              >
                <Star className={`size-6 ${n <= rating ? 'fill-accent text-accent' : 'text-muted'}`} />
              </button>
            ))}
            {rating > 0 && <span className="ms-2 self-center text-sm font-semibold text-muted">{t('fbRatingN', { n: num(rating) })}</span>}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="label">{t('fbBest')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {PARTS.map((p) => (
              <Choice key={p.id} active={best === p.id} onClick={() => setBest(best === p.id ? null : p.id)}>
                {t(p.label)}
              </Choice>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="label">{t('fbChange')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {CHANGE.map((c) => (
              <Choice key={c} active={willChange === c} onClick={() => setWillChange(willChange === c ? null : c)}>
                {t(`fb_${c}` as StringKey)}
              </Choice>
            ))}
          </div>
        </fieldset>

        <label className="label mt-5" htmlFor="fb-comment">
          {t('fbComment')} <span className="font-normal text-muted">({t('optional')})</span>
        </label>
        <textarea id="fb-comment" rows={3} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} dir="auto" className="input resize-y" />
        <p className="hint">{t('descHint')}</p>

        <button type="submit" disabled={busy} className="btn-primary mt-5 w-full text-base">
          <Send className="size-4 rtl:-scale-x-100" /> {busy ? t('sending') : t('fbSend')}
        </button>
        {msg && (
          <p role="status" className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${msgs[msg].tone}`}>
            {msg === 'sent' && <CheckCircle2 className="size-4 shrink-0" />}
            {t(msgs[msg].key)}
          </p>
        )}
      </form>
    </Sheet>
  );
}
