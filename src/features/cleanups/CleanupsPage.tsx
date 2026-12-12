import { useMemo, useState } from 'react';
import { CalendarDays, CalendarPlus, CheckCircle2, Flame, ImageDown, MapPin, Megaphone, Navigation, Share2, Sparkles, UserPlus, Users, type LucideIcon } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { StringKey } from '../../i18n/strings';
import { joinMission, useData } from '../../lib/data';
import { hotspots, since } from '../../lib/cluster';
import { mapsLink, nearestPlace } from '../../lib/places';
import { go, linkTo } from '../../lib/route';
import { shareText } from '../../lib/share';
import { shareCard } from '../../lib/card';
import { CATEGORY_COLORS, type Category, type Mission } from '../../lib/types';
import { UAE_TZ } from '../../lib/time';
import { buildIcs, downloadIcs } from '../../lib/ics';
import { Card, SectionTitle } from '../../components/ui';

const catKey = (c: string) => `cat_${c}` as StringKey;

export default function CleanupsPage() {
  const { t, lang, num, date, dir } = useI18n();
  const data = useData();
  const [joinError, setJoinError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const now = new Date();
  const upcoming = data.missions.filter((m) => m.status === 'planned' && Date.parse(m.startsAt) >= now.getTime() - 6 * 3600_000);
  const done = data.missions.filter((m) => m.status === 'done').sort((a, b) => (a.startsAt < b.startsAt ? 1 : -1));
  const open = useMemo(() => hotspots(data.reports.filter((r) => r.cleanupStatus === 'open')), [data.reports]);

  const week = useMemo(() => {
    const reports = since(data.reports, 7);
    const counts: Record<string, number> = {};
    for (const r of reports) counts[r.category] = (counts[r.category] ?? 0) + 1;
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return { reports: reports.length, top: top?.[0] as Category | undefined, cleanups: since(done, 7).length };
  }, [data.reports, done]);

  const onShareWeek = () =>
    void shareCard(
      {
        title: t('weekCardTitle'),
        stats: [
          { label: t('weekReports'), value: num(week.reports) },
          { label: t('weekCleanups'), value: num(week.cleanups), tone: 'good' },
          ...(week.top ? [{ label: t('weekTop'), value: t(catKey(week.top)) }] : []),
          { label: t('hotspotsTitle'), value: num(open.length), tone: 'bad' as const },
        ],
        footer: `${t('appName')} · ${t('appRegion')}`,
        rtl: dir === 'rtl',
      },
      'eco-twin-week.png',
      t('shareAppText'),
      linkTo('cleanups'),
    ).catch(() => undefined);

  const onCalendar = (m: Mission) =>
    downloadIcs(
      buildIcs({
        uid: m.id,
        start: m.startsAt,
        hours: 2,
        title: m.title[lang],
        location: m.meetingPoint[lang] || nearestPlace(m, lang),
        description: `${t('calendarNote')}\n${mapsLink(m)}`,
        url: linkTo('cleanups'),
        lat: m.lat,
        lng: m.lng,
      }),
      'eco-twin-cleanup.ics',
    );

  const onJoin = async (m: Mission) => {
    setBusy(m.id);
    setJoinError(null);
    const ok = await joinMission(m.id);
    setBusy(null);
    if (!ok) setJoinError(m.id);
  };

  return (
    <div>
      <SectionTitle icon={<Users className="size-5" />} title={t('cleanupsTitle')} intro={t('cleanupsIntro')} />

      {/* ---------- this week ---------- */}
      <Card className="mb-6 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line bg-brand-soft/60 px-5 py-3">
          <Sparkles className="size-4 text-brand" />
          <h2 className="text-sm font-bold text-brand">{t('weekTitle')}</h2>
          <button type="button" onClick={onShareWeek} className="-my-1.5 ms-auto inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-brand hover:bg-card">
            <ImageDown className="size-4" /> {t('shareImage')}
          </button>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-line rtl:divide-x-reverse">
          <div className="p-4 sm:p-5">
            <dt className="text-xs font-medium text-muted">{t('weekReports')}</dt>
            <dd className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">{num(week.reports)}</dd>
          </div>
          <div className="p-4 sm:p-5">
            <dt className="text-xs font-medium text-muted">{t('weekTop')}</dt>
            <dd className="mt-1.5 text-sm font-bold leading-tight sm:text-base">
              {week.top ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLORS[week.top] }} />
                  {t(catKey(week.top))}
                </span>
              ) : (
                <span className="text-muted">{t('none')}</span>
              )}
            </dd>
          </div>
          <div className="p-4 sm:p-5">
            <dt className="text-xs font-medium text-muted">{t('weekCleanups')}</dt>
            <dd className="mt-1 text-2xl font-extrabold tabular-nums sm:text-3xl">{num(week.cleanups)}</dd>
          </div>
        </dl>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ---------- planned ---------- */}
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <CalendarDays className="size-5 text-brand" /> {t('upcoming')}
          </h2>
          {upcoming.length === 0 ? (
            <Empty
              Icon={CalendarDays}
              text={t('noUpcoming')}
              action={{ label: t('shareApp'), Icon: Share2, onClick: () => void shareText(t('shareAppText'), linkTo('report')) }}
            />
          ) : (
            <ul className="space-y-3">
              {upcoming.map((m) => {
                const joined = data.joined.includes(m.id);
                // The database only accepts joins before the start time.
                const started = Date.parse(m.startsAt) <= now.getTime();
                return (
                  <li key={m.id}>
                    <Card className="p-4">
                      <div className="flex gap-3">
                        <div className="grid w-14 shrink-0 place-items-center rounded-xl bg-brand-soft py-2 text-center text-brand">
                          <span className="text-xl font-extrabold leading-none">{new Date(m.startsAt).toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', { day: 'numeric', timeZone: UAE_TZ })}</span>
                          <span className="text-[11px] font-semibold">{new Date(m.startsAt).toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', { month: 'short', timeZone: UAE_TZ })}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold leading-snug">{m.title[lang]}</h3>
                          <p className="mt-0.5 text-sm text-muted">{date(m.startsAt, true)}</p>
                          {m.meetingPoint[lang] && (
                            <p className="mt-1 flex items-center gap-1 text-sm">
                              <MapPin className="size-3.5 text-muted" /> {m.meetingPoint[lang]}
                            </p>
                          )}
                          <p className="mt-1 text-xs font-semibold text-brand">{t('joinedCount', { n: m.joins })}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" disabled={joined || started || busy === m.id} onClick={() => void onJoin(m)} className={joined || started ? 'btn-soft' : 'btn-primary'}>
                          {joined ? <CheckCircle2 className="size-4" /> : <UserPlus className="size-4" />}
                          {joined ? t('joined') : started ? t('missionStarted') : t('join')}
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => onCalendar(m)}>
                          <CalendarPlus className="size-4" /> {t('addCalendar')}
                        </button>
                        <a href={mapsLink(m)} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                          <Navigation className="size-4" /> {t('directions')}
                        </a>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => void shareText(`${t('shareMission', { title: m.title[lang], date: date(m.startsAt, true) })}`, mapsLink(m))}
                        >
                          <Share2 className="size-4" /> {t('share')}
                        </button>
                      </div>
                      {joinError === m.id && <p className="mt-2 text-sm font-semibold text-bad">{t('joinFail')}</p>}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* ---------- hotspots ---------- */}
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <Flame className="size-5 text-bad" /> {t('hotspotsTitle')}
          </h2>
          {open.length === 0 ? (
            <Empty Icon={Flame} text={t('noHotspots')} action={{ label: t('reportHere'), Icon: Megaphone, onClick: () => go('report') }} />
          ) : (
            <ul className="space-y-3">
              {open.slice(0, 8).map((h) => (
                <li key={`${h.lat},${h.lng}`}>
                  <Card className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold">{t('hotspotLabel', { place: nearestPlace(h, lang) })}</h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {h.categories.slice(0, 3).map((c) => (
                            <span key={c.id} className="chip bg-bg">
                              <span className="size-2 rounded-full" style={{ background: CATEGORY_COLORS[c.id as Category] }} />
                              {t(catKey(c.id))} · {num(c.n)}
                            </span>
                          ))}
                        </div>
                      </div>
                      <span className="chip shrink-0 bg-bad/10 text-bad">{h.count === 1 ? t('hotspotReport1') : t('hotspotReports', { n: h.count })}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className="btn-soft" onClick={() => go('report', { at: `${h.lat.toFixed(5)},${h.lng.toFixed(5)}` })}>
                        <MapPin className="size-4" /> {t('showOnMap')}
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => void shareText(t('shareHotspot', { n: h.count }), linkTo('report', { at: `${h.lat.toFixed(5)},${h.lng.toFixed(5)}` }))}
                      >
                        <Share2 className="size-4" /> {t('share')}
                      </button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ---------- done ---------- */}
      {done.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <CheckCircle2 className="size-5 text-good" /> {t('done')}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {done.map((m) => (
              <li key={m.id}>
                <Card className="overflow-hidden">
                  {m.afterPhotoUrl && <img src={m.afterPhotoUrl} alt="" loading="lazy" className="aspect-video w-full object-cover" />}
                  <div className="p-4">
                    <h3 className="font-bold">{m.title[lang]}</h3>
                    <p className="text-sm text-muted">{date(m.startsAt)}</p>
                    <p className="mt-2 text-sm font-semibold text-good">{m.reportsCleared === 1 ? t('reportCleared1') : t('reportsCleared', { n: m.reportsCleared })}</p>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Empty({ Icon, text, action }: { Icon: LucideIcon; text: string; action?: { label: string; Icon: LucideIcon; onClick: () => void } }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-5 py-8 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
        <Icon className="size-6" />
      </span>
      <p className="mt-3 max-w-xs text-sm text-muted">{text}</p>
      {action && (
        <button type="button" onClick={action.onClick} className="btn-soft mt-4">
          <action.Icon className="size-4" /> {action.label}
        </button>
      )}
    </div>
  );
}
