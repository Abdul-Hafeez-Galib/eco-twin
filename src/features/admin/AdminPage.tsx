import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { CalendarPlus, Check, Download, EyeOff, LogOut, MapPin, RefreshCw, RotateCcw, ShieldCheck, Star, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { StringKey } from '../../i18n/strings';
import {
  createMission,
  feedbackCsv,
  getSession,
  isModerator,
  listFeedback,
  setFeedbackHidden,
  listMissions,
  listReports,
  onAuthChange,
  reviewReport,
  setCleanup,
  signIn,
  signOut,
  updateMission,
  type AdminMission,
  type AdminReport,
  type FeedbackRow,
} from '../../lib/admin';
import { supabase } from '../../lib/supabase';
import { hotspots } from '../../lib/cluster';
import { mapsLink, nearestPlace } from '../../lib/places';
import { CATEGORY_COLORS, inArea } from '../../lib/types';
import { refresh as refreshPublic } from '../../lib/data';
import { Card, SectionTitle, Segmented } from '../../components/ui';

type View = 'pending' | 'approved' | 'missions' | 'feedback';

export default function AdminPage() {
  const { t } = useI18n();
  const [session, setSession] = useState<Session | null>(null);
  const [mod, setMod] = useState<boolean | null>(null);

  useEffect(() => {
    void getSession().then(setSession);
    return onAuthChange(setSession);
  }, []);

  const userId = session?.user.id ?? null;
  useEffect(() => {
    setMod(null);
    if (userId) void isModerator().then(setMod);
  }, [userId]);

  return (
    <div>
      <SectionTitle icon={<ShieldCheck className="size-5" />} title={t('adminTitle')} intro={t('adminIntro')} />
      {!supabase ? (
        <Card className="p-5 text-sm text-muted">{t('adminNotConnected')}</Card>
      ) : !session ? (
        <SignIn />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-muted">
            <span>{t('signedInAs', { email: session.user.email ?? '' })}</span>
            <button type="button" className="btn-ghost ms-auto" onClick={() => void signOut()}>
              <LogOut className="size-4 rtl:-scale-x-100" /> {t('signOut')}
            </button>
          </div>
          {mod === false && <Card className="p-5 text-sm font-semibold text-bad">{t('notModerator')}</Card>}
          {mod === true && <Dashboard />}
        </>
      )}
    </div>
  );
}

function SignIn() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFailed(!(await signIn(email, password)));
    setBusy(false);
  };
  return (
    <Card className="mx-auto max-w-sm p-5">
      <form onSubmit={onSubmit}>
        <label className="label" htmlFor="admin-email">{t('email')}</label>
        <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" dir="ltr" />
        <label className="label mt-4" htmlFor="admin-password">{t('password')}</label>
        <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" dir="ltr" />
        <button type="submit" disabled={busy} className="btn-primary mt-5 w-full">
          {busy ? t('signingIn') : t('signIn')}
        </button>
        {failed && <p role="alert" className="mt-3 text-sm font-semibold text-bad">{t('signInFail')}</p>}
      </form>
    </Card>
  );
}

function Dashboard() {
  const { t, num } = useI18n();
  const [view, setView] = useState<View>('pending');
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [missions, setMissions] = useState<AdminMission[]>([]);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const [r, m, f] = await Promise.all([listReports(), listMissions(), listFeedback()]);
      setReports(r);
      setMissions(m);
      setFeedback(f);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const after = async (ok: boolean) => {
    await load();
    if (!ok) setError(true); // after load(), so a successful reload doesn't hide the failure
    void refreshPublic();
  };

  const pending = reports.filter((r) => r.status === 'pending');
  const approved = reports.filter((r) => r.status === 'approved');

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="max-w-full overflow-x-auto">
          <Segmented
            label={t('adminTitle')}
            value={view}
            onChange={setView}
            options={[
              { value: 'pending', label: t('tabPending', { n: num(pending.length) }) },
              { value: 'approved', label: t('tabApproved', { n: num(approved.length) }) },
              { value: 'missions', label: t('tabMissions') },
              { value: 'feedback', label: t('tabFeedback', { n: num(feedback.length) }) },
            ]}
          />
        </div>
        <button type="button" className="btn-ghost ms-auto" onClick={() => void load()}>
          <RefreshCw className="size-4" /> {t('refresh')}
        </button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{t('saveFailed')}</p>}

      {view === 'pending' && (
        <>
          <p className="hint mb-3">{t('reviewRule')}</p>
          <ReportList
            items={pending}
            empty={t('nothingPending')}
            actions={(r) => (
              <>
                <button type="button" className="btn-primary" onClick={() => void reviewReport(r.id, 'approved').then(after)}>
                  <Check className="size-4" /> {t('approve')}
                </button>
                <button type="button" className="btn-ghost text-bad" onClick={() => void reviewReport(r.id, 'hidden').then(after)}>
                  <EyeOff className="size-4" /> {t('hide')}
                </button>
              </>
            )}
          />
        </>
      )}

      {view === 'approved' && (
        <ReportList
          items={approved}
          empty={t('nothingApproved')}
          actions={(r) =>
            r.cleanupStatus === 'done' ? (
              <button type="button" className="btn-ghost" onClick={() => void setCleanup(r.id, 'open').then(after)}>
                <RotateCcw className="size-4" /> {t('reopen')}
              </button>
            ) : (
              <>
                <button type="button" className="btn-soft" onClick={() => void setCleanup(r.id, 'done').then(after)}>
                  <Check className="size-4" /> {t('markCleaned')}
                </button>
                <button type="button" className="btn-ghost text-bad" onClick={() => void reviewReport(r.id, 'hidden').then(after)}>
                  <EyeOff className="size-4" /> {t('hide')}
                </button>
              </>
            )
          }
        />
      )}

      {view === 'missions' && <Missions missions={missions} reports={approved} after={after} />}
      {view === 'feedback' && <Feedback rows={feedback} after={after} />}
    </div>
  );
}

function ReportList({ items, empty, actions }: { items: AdminReport[]; empty: string; actions: (r: AdminReport) => ReactNode }) {
  const { t, lang, date } = useI18n();
  if (!items.length) return <Card className="p-8 text-center text-sm text-muted">{empty}</Card>;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((r) => (
        <li key={r.id}>
          <Card className="overflow-hidden">
            {r.photoUrl && <img src={r.photoUrl} alt="" loading="lazy" className="max-h-56 w-full object-cover" />}
            <div className="p-4">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLORS[r.category] }} />
                <h3 className="font-bold">{t(`cat_${r.category}` as StringKey)}</h3>
                {r.cleanupStatus === 'done' && <span className="chip ms-auto bg-good/10 text-good">{t('cleaned')}</span>}
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {date(r.createdAt, true)} · {nearestPlace(r, lang)}
              </p>
              {r.description && <p className="mt-2 text-sm leading-relaxed" dir="auto">{r.description}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {actions(r)}
                <a href={mapsLink(r)} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                  <MapPin className="size-4" /> {t('openInMaps')}
                </a>
              </div>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function toUaeIso(local: string): string {
  // <input type="datetime-local"> gives "2026-12-12T08:00"; clean-ups are planned in UAE time (UTC+4, no daylight saving).
  return new Date(`${local}:00+04:00`).toISOString();
}

function Missions({ missions, reports, after }: { missions: AdminMission[]; reports: AdminReport[]; after: (ok: boolean) => Promise<void> }) {
  const { t, num, lang, date } = useI18n();
  const spots = useMemo(() => hotspots(reports.filter((r) => r.cleanupStatus === 'open')), [reports]);
  const empty = { titleEn: '', titleAr: '', when: '', meetingEn: '', meetingAr: '', lat: '', lng: '' };
  const [f, setF] = useState(empty);
  const [msg, setMsg] = useState<StringKey | null>(null);
  const [cleared, setCleared] = useState<Record<string, string>>({});
  const set = (patch: Partial<typeof f>) => setF((s) => ({ ...s, ...patch }));

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    const lat = Number(f.lat);
    const lng = Number(f.lng);
    if (!f.titleEn.trim() || !f.titleAr.trim() || !f.when || !Number.isFinite(lat) || !Number.isFinite(lng) || !inArea(lat, lng) || new Date(toUaeIso(f.when)).getTime() <= Date.now()) {
      setMsg('missionInvalid');
      return;
    }
    const ok = await createMission({
      titleEn: f.titleEn,
      titleAr: f.titleAr,
      startsAt: toUaeIso(f.when),
      lat,
      lng,
      meetingPointEn: f.meetingEn,
      meetingPointAr: f.meetingAr,
    });
    setMsg(ok ? 'missionCreated' : 'saveFailed');
    if (ok) setF(empty);
    await after(ok);
  };

  const statusKey = { planned: 'statusPlanned', done: 'statusDone', cancelled: 'statusCancelled' } as const;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <CalendarPlus className="size-5 text-brand" /> {t('newMission')}
        </h2>
        <form onSubmit={onCreate} noValidate className="mt-3 grid gap-3">
          <Field id="m-title-en" label={t('titleEn')} value={f.titleEn} onChange={(v) => set({ titleEn: v })} dir="ltr" />
          <Field id="m-title-ar" label={t('titleAr')} value={f.titleAr} onChange={(v) => set({ titleAr: v })} dir="rtl" />
          <Field id="m-when" label={t('startsAt')} type="datetime-local" value={f.when} onChange={(v) => set({ when: v })} dir="ltr" />
          {spots.length > 0 && (
            <div>
              <label className="label" htmlFor="m-spot">{t('fromHotspot')}</label>
              <select
                id="m-spot"
                className="input"
                defaultValue=""
                onChange={(e) => {
                  const s = spots[Number(e.target.value)];
                  if (s) set({ lat: s.lat.toFixed(5), lng: s.lng.toFixed(5) });
                }}
              >
                <option value="" disabled>—</option>
                {spots.map((s, i) => (
                  <option key={`${s.lat},${s.lng}`} value={i}>
                    {t('hotspotLabel', { place: nearestPlace(s, lang) })} · {s.count === 1 ? t('hotspotReport1') : t('hotspotReports', { n: s.count })}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field id="m-lat" label={t('latitude')} type="number" value={f.lat} onChange={(v) => set({ lat: v })} dir="ltr" />
            <Field id="m-lng" label={t('longitude')} type="number" value={f.lng} onChange={(v) => set({ lng: v })} dir="ltr" />
          </div>
          <Field id="m-meet-en" label={t('meetingEn')} value={f.meetingEn} onChange={(v) => set({ meetingEn: v })} dir="ltr" />
          <Field id="m-meet-ar" label={t('meetingAr')} value={f.meetingAr} onChange={(v) => set({ meetingAr: v })} dir="rtl" />
          <button type="submit" className="btn-primary mt-1">{t('createMission')}</button>
          {msg && (
            <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${msg === 'missionCreated' ? 'bg-good/10 text-good' : 'bg-bad/10 text-bad'}`}>
              {t(msg)}
            </p>
          )}
        </form>
      </Card>

      <div>
        {missions.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted">{t('noMissions')}</Card>
        ) : (
          <ul className="grid gap-3">
            {missions.map((m) => (
              <li key={m.id}>
                <Card className="p-4">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold">{lang === 'ar' ? m.titleAr : m.titleEn}</h3>
                      <p className="text-sm text-muted">{date(m.startsAt, true)} · {nearestPlace(m, lang)}</p>
                    </div>
                    <span className={`chip shrink-0 ${m.status === 'done' ? 'bg-good/10 text-good' : m.status === 'cancelled' ? 'bg-bad/10 text-bad' : 'bg-brand-soft text-brand'}`}>
                      {t(statusKey[m.status])}
                    </span>
                  </div>
                  {m.status === 'planned' && (
                    <div className="mt-3 flex flex-wrap items-end gap-2">
                      <div className="w-36">
                        <label className="label" htmlFor={`cleared-${m.id}`}>{t('reportsClearedLabel')}</label>
                        <input
                          id={`cleared-${m.id}`}
                          type="number"
                          min={0}
                          className="input py-2"
                          value={cleared[m.id] ?? ''}
                          onChange={(e) => setCleared((c) => ({ ...c, [m.id]: e.target.value }))}
                        />
                      </div>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => void updateMission(m.id, { status: 'done', reportsCleared: Math.max(0, Math.round(Number(cleared[m.id] ?? 0)) || 0) }).then(after)}
                      >
                        <Check className="size-4" /> {t('markDone')}
                      </button>
                      <button type="button" className="btn-ghost text-bad" onClick={() => void updateMission(m.id, { status: 'cancelled' }).then(after)}>
                        <X className="size-4" /> {t('cancelMission')}
                      </button>
                    </div>
                  )}
                  {m.status === 'done' && <p className="mt-2 text-sm font-semibold text-good">{m.reportsCleared === 1 ? t('reportCleared1') : t('reportsCleared', { n: num(m.reportsCleared) })}</p>}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Field({ id, label, value, onChange, type = 'text', dir }: { id: string; label: string; value: string; onChange: (v: string) => void; type?: string; dir?: 'ltr' | 'rtl' }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="input" dir={dir} step={type === 'number' ? 'any' : undefined} />
    </div>
  );
}

function Feedback({ rows, after }: { rows: FeedbackRow[]; after: (ok: boolean) => Promise<void> }) {
  const { t, num, date } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  if (!rows.length) return <Card className="p-8 text-center text-sm text-muted">{t('noFeedback')}</Card>;
  // The summary matches the public count: hidden responses are left out.
  const counted = rows.filter((r) => !r.hidden);
  const avg = counted.length ? counted.reduce((s, r) => s + r.rating, 0) / counted.length : 0;
  const yes = counted.filter((r) => r.will_change === 'yes').length;
  const toggle = async (r: FeedbackRow) => {
    setBusy(r.id);
    await after(await setFeedbackHidden(r.id, !r.hidden));
    setBusy(null);
  };
  const download = () => {
    const blob = new Blob([`\uFEFF${feedbackCsv(rows)}`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `eco-twin-feedback-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  return (
    <div>
      <Card className="mb-3 flex flex-wrap items-center gap-3 p-4">
        <p className="font-semibold">{t('feedbackSummary', { n: num(counted.length), avg: num(avg, 1), yes: num(yes) })}</p>
        <button type="button" className="btn-soft ms-auto" onClick={download}>
          <Download className="size-4" /> {t('downloadCsv')}
        </button>
      </Card>
      <ul className="grid gap-3 md:grid-cols-2">
        {rows.map((r) => (
          <li key={r.id}>
            <Card className="p-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-bold">{t(`role_${r.role}` as StringKey)}</span>
                <span className="inline-flex items-center gap-0.5 text-accent" aria-label={t('fbRatingN', { n: r.rating })}>
                  {Array.from({ length: r.rating }, (_, i) => (
                    <Star key={i} className="size-3.5 fill-current" />
                  ))}
                </span>
                <span className="ms-auto text-xs text-muted">{date(r.created_at)}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {r.best && t(({ farm: 'tabFarm', report: 'tabReports', cleanups: 'tabCleanups', guide: 'tabGuide' } as const)[r.best as 'farm'])}
                {r.will_change && ` · ${t('fbChange')} ${t(`fb_${r.will_change}` as StringKey)}`}
              </p>
              {r.comment && <p className="mt-2 text-sm leading-relaxed" dir="auto">{r.comment}</p>}
              <div className="mt-3 flex items-center gap-2">
                {r.hidden && <span className="text-xs font-semibold text-bad">{t('fbHidden')}</span>}
                <button type="button" disabled={busy === r.id} onClick={() => void toggle(r)} className="btn-ghost ms-auto py-1.5 text-xs">
                  {r.hidden ? <RotateCcw className="size-3.5" /> : <EyeOff className="size-3.5" />} {r.hidden ? t('fbShow') : t('fbHide')}
                </button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
