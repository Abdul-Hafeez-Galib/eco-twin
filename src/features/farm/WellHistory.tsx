import { useEffect, useMemo, useState } from 'react';
import { History, TrendingDown, TrendingUp, Minus, X } from 'lucide-react';
import { Card } from '../../components/ui';
import { useI18n } from '../../i18n/useI18n';
import { storage } from '../../lib/storage';
import { addTest, cleanTests, waterTrend, type WaterTest } from '../../lib/watertests';

const KEY = 'watertests.v1';
/** The farm simulator accepts water up to 20 dS/m. */
const MAX_EC = 20;
// The phone's local date (toISOString would give the UTC date, a day behind in the UAE before 4 am).
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The farm's own water tests over time (saved on this phone only) and whether the well is getting saltier. */
export function WellHistory({ currentEC, onUse }: { currentEC: number; onUse: (ec: number) => void }) {
  const { t, num, lang } = useI18n();
  const [tests, setTests] = useState<WaterTest[]>(() => cleanTests(storage.getJSON<unknown>(KEY, [])));
  const [date, setDate] = useState(today);
  useEffect(() => {
    storage.setJSON(KEY, tests);
  }, [tests]);

  const trend = useMemo(() => waterTrend(tests), [tests]);
  const fmtDate = (d: string) =>
    new Date(`${d}T00:00:00`).toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const round1 = (n: number) => Math.round(n * 10) / 10;
  const flat = trend !== null && Math.abs(trend.perYear) < 0.1;

  return (
    <Card className="p-5">
      <h3 className="flex items-center gap-2 font-bold">
        <History className="size-5 text-brand" /> {t('wtTitle')}
      </h3>
      <p className="mt-1 text-sm text-muted">{t('wtIntro')}</p>

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="mb-1 block text-xs font-semibold text-muted">{t('wtDate')}</span>
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} className="input" />
        </label>
        <button
          type="button"
          className="btn-primary"
          disabled={!date || date > today()}
          onClick={() => setTests((ts) => addTest(ts, { date, ec: round1(currentEC) }))}
        >
          {t('wtSave', { ec: num(round1(currentEC), 1) })}
        </button>
      </div>

      {tests.length > 0 && (
        <>
          {tests.length >= 2 && <Sparkline tests={tests} label={t('wtChart')} />}
          <ul className="mt-3 divide-y divide-line">
            {[...tests].reverse().map((w) => (
              <li key={w.date} className="flex items-center gap-2 py-2">
                <span className="flex-1 text-sm">{fmtDate(w.date)}</span>
                <button type="button" onClick={() => onUse(w.ec)} className="min-h-9 rounded-full px-3 text-sm font-bold tabular-nums text-brand hover:bg-brand-soft" title={t('wtUse')}>
                  {num(w.ec, 1)} <span className="text-xs font-normal text-muted">{t('dsm')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTests((ts) => ts.filter((x) => x.date !== w.date))}
                  aria-label={t('wtDelete', { date: fmtDate(w.date) })}
                  className="grid size-9 place-items-center rounded-full text-muted hover:text-bad"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>

          {!trend ? (
            <p className="hint">{t('wtOne')}</p>
          ) : (
            <div className={`mt-3 rounded-xl px-3 py-3 ${flat ? 'bg-brand-soft' : trend.perYear > 0 ? 'bg-bad/10' : 'bg-good/10'}`}>
              <p className="flex items-start gap-2 text-sm font-semibold">
                {flat ? (
                  <Minus className="mt-0.5 size-4 shrink-0 text-brand" />
                ) : trend.perYear > 0 ? (
                  <TrendingUp className="mt-0.5 size-4 shrink-0 text-bad" />
                ) : (
                  <TrendingDown className="mt-0.5 size-4 shrink-0 text-good" />
                )}
                {flat
                  ? t('wtSame')
                  : trend.perYear > 0
                    ? t('wtSaltier', { d: num(round1(trend.perYear), 1) })
                    : t('wtFresher', { d: num(round1(trend.perYear), 1) })}
              </p>
              {!flat && trend.perYear > 0 && (
                <>
                  <p className="mt-1 text-sm">{t('wtProject', { y: num(trend.years), ec: num(round1(trend.projected), 1) })}</p>
                  {trend.projected > MAX_EC && <p className="mt-1 text-xs text-muted">{t('wtCap')}</p>}
                  <button type="button" className="btn-soft mt-2 w-full" onClick={() => onUse(Math.min(MAX_EC, round1(trend.projected)))}>
                    {t('wtSee', { ec: num(Math.min(MAX_EC, round1(trend.projected)), 1) })}
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-muted">{t('wtNote')}</p>
    </Card>
  );
}

/** A tiny line chart of the tests, oldest on the start side. */
function Sparkline({ tests, label }: { tests: WaterTest[]; label: string }) {
  const W = 300;
  const H = 64;
  const P = 6;
  const xs = tests.map((x) => Date.parse(x.date));
  const ys = tests.map((x) => x.ec);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const px = (x: number) => P + ((x - x0) / (x1 - x0 || 1)) * (W - 2 * P);
  const py = (y: number) => H - P - ((y - y0) / (y1 - y0 || 1)) * (H - 2 * P);
  const pts = tests.map((x) => `${px(Date.parse(x.date)).toFixed(1)},${py(x.ec).toFixed(1)}`);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="mt-4 h-16 w-full rtl:-scale-x-100">
      <polyline points={pts.join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" className="text-brand" />
      {pts.map((p) => {
        const [cx, cy] = p.split(',');
        return <circle key={p} cx={cx} cy={cy} r="4" className="fill-card stroke-brand" strokeWidth="2.5" />;
      })}
    </svg>
  );
}
