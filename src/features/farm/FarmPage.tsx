import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Droplets, ImageDown, Info, Pause, Pencil, Play, Printer, RotateCcw, Share2, Sprout, Square, Volume2, HelpCircle } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { StringKey } from '../../i18n/strings';
import { CROPS, cropById } from '../../lib/crops';
import { atYear, blendEC, compare, extraLitres, minBlendShare, rankCrops, readingToEC, type MeterUnit } from '../../lib/model';
import { storage } from '../../lib/storage';
import { linkTo } from '../../lib/route';
import { shareText } from '../../lib/share';
import { shareCard } from '../../lib/card';
import { pickVoice, speakableText, splitSentences } from '../../lib/speech';
import { Card, SectionTitle, Stat } from '../../components/ui';
import { MODEL_URL } from '../about/AboutSheet';
import { SoilScene } from './SoilScene';
import { FarmReport } from './FarmReport';
import { InstallCard } from '../../components/InstallCard';
import { WellHistory } from './WellHistory';

const LF_OPTIONS: { value: number; label: StringKey }[] = [
  { value: 0.05, label: 'lfLow' },
  { value: 0.1, label: 'lfMed' },
  { value: 0.2, label: 'lfHigh' },
];

interface Inputs {
  ecw: number;
  cropId: string;
  lf: number;
  soil: string;
  blend: boolean;
  ec2: number;
  /** Share of the second water, percent. */
  share: number;
  /** Water given now, litres per day for one tree or area (optional, as typed). */
  litres: string;
}
const DEFAULTS: Inputs = { ecw: 6, cropId: 'date_palm', lf: 0.1, soil: '', blend: false, ec2: 1, share: 30, litres: '' };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const numIn = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : fallback;

/** Saved settings come from the phone's storage, so check every field before using it. */
function loadInputs(): Inputs {
  const s = storage.getJSON<Partial<Record<keyof Inputs, unknown>>>('farm.v1', {}) ?? {};
  return {
    ecw: numIn(s.ecw, 0.5, 20, DEFAULTS.ecw),
    cropId: typeof s.cropId === 'string' && CROPS.some((c) => c.id === s.cropId) ? s.cropId : DEFAULTS.cropId,
    lf: LF_OPTIONS.some((o) => o.value === s.lf) ? (s.lf as number) : DEFAULTS.lf,
    soil: typeof s.soil === 'string' ? s.soil : DEFAULTS.soil,
    blend: s.blend === true,
    ec2: numIn(s.ec2, 0.1, 10, DEFAULTS.ec2),
    share: numIn(s.share, 0, 100, DEFAULTS.share),
    litres: typeof s.litres === 'string' ? s.litres.slice(0, 12) : DEFAULTS.litres,
  };
}

export default function FarmPage() {
  const { t, num, lang, dir } = useI18n();
  const pct = (n: number) => `${num(n)}${lang === 'ar' ? '٪' : '%'}`;
  const [inputs, setInputs] = useState<Inputs>(loadInputs);
  // What the person is typing in the water box; applied when it is a valid number, tidied on leaving the box.
  const [ecwText, setEcwText] = useState<string | null>(null);
  const [year, setYear] = useState(0);
  const [tds, setTds] = useState('');
  const [meterUnit, setMeterUnit] = useState<MeterUnit>('us');
  const [playing, setPlaying] = useState(false);
  const [help, setHelp] = useState<HelpKey | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    storage.setJSON('farm.v1', inputs);
  }, [inputs]);

  const crop = cropById(inputs.cropId);
  const soilRaw = inputs.soil.trim() === '' ? null : Number(inputs.soil);
  // Negative or non-numbers are ignored (the model then starts from the water's salinity); very high values are capped.
  const soilNum = soilRaw != null && Number.isFinite(soilRaw) && soilRaw >= 0 ? Math.min(soilRaw, 40) : null;
  const ecw = inputs.blend ? blendEC(inputs.ecw, inputs.ec2, inputs.share / 100) : inputs.ecw;
  const result = useMemo(
    () => compare({ ECw: ecw, crop, currentLF: inputs.lf, startECe: soilNum != null && Number.isFinite(soilNum) ? soilNum : null }),
    [ecw, crop, inputs.lf, soilNum],
  );
  const blendNeed = inputs.blend ? minBlendShare(inputs.ecw, inputs.ec2, crop.a, inputs.lf) : 0;
  const tdsEC = Number(tds) > 0 ? Math.min(20, Math.max(0.5, +readingToEC(Number(tds), meterUnit).toFixed(1))) : null;
  const fits = useMemo(
    () => rankCrops({ ECw: ecw, crops: CROPS, currentLF: inputs.lf, startECe: soilNum }),
    [ecw, inputs.lf, soilNum],
  );
  const cur = atYear(result.current, year);
  const rec = atYear(result.recommended, year);

  // Animate years 0 -> 5.
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setYear((y) => {
        const next = Math.min(5, y + dt * 0.75);
        if (next >= 5) setPlaying(false);
        return next;
      });
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  const onPlay = () => {
    if (year >= 5) setYear(0);
    setPlaying((p) => !p);
  };
  const update = (patch: Partial<Inputs>) => setInputs((s) => ({ ...s, ...patch }));
  const whole = Math.floor(year + 1e-6);
  const unit = t('dsm');

  const end0 = { cur: result.current.at(-1)!, rec: result.recommended.at(-1)! };
  const advice = result.alreadyOk
    ? { tone: 'good' as const, Icon: CheckCircle2, text: t('adviceOk') }
    : !result.feasible
      ? {
          tone: 'bad' as const,
          Icon: AlertTriangle,
          text:
            end0.rec.yield - end0.cur.yield < 1
              ? t('adviceNoShort')
              : t('adviceNo', { pct: Math.round(result.extraWaterPct), cur: pct(end0.cur.yield), rec: pct(end0.rec.yield) }),
        }
      : { tone: 'brand' as const, Icon: Droplets, text: t('adviceMore', { pct: Math.round(result.extraWaterPct), lf: Math.round(result.recommendedLF * 100) }) };

  const end = { cur: result.current.at(-1)!, rec: result.recommended.at(-1)! };
  const onShare = () =>
    shareText(
      t('shareFarmText', { crop: crop.name[lang], cur: pct(end.cur.yield), rec: pct(end.rec.yield) }),
      linkTo('farm'),
    );

  const onShareImage = () =>
    void shareCard(
      {
        title: t('farmCardTitle', { crop: crop.name[lang] }),
        subtitle: `${t('waterEC')}: ${num(ecw, 1)} ${unit}`,
        stats: [
          { label: `${t('current')} · ${t('yield')}`, value: pct(end.cur.yield), tone: 'bad' },
          { label: `${t('recommended')} · ${t('yield')}`, value: pct(end.rec.yield), tone: 'good' },
          { label: `${t('currentShort')} · ${t('salt')} (${unit})`, value: num(end.cur.ECe, 1) },
          { label: `${t('recommendedShort')} · ${t('salt')} (${unit})`, value: num(end.rec.ECe, 1) },
        ],
        footer: t('cardFooter'),
        rtl: dir === 'rtl',
      },
      'eco-twin-farm.png',
      t('shareFarmText', { crop: crop.name[lang], cur: pct(end.cur.yield), rec: pct(end.rec.yield) }),
      linkTo('farm'),
    ).catch(() => undefined);

  const extraAdvice = [
    ...(!result.alreadyOk && result.feasible ? [t('adviceDrainage')] : []),
    // Groundwater is limited in Al Dhafra: when the extra water is large, point to better water first.
    ...(!result.alreadyOk && result.extraWaterPct >= 30 && !inputs.blend ? [t('adviceGroundwater')] : []),
    ...(!result.alreadyOk && blendNeed !== 0
      ? [blendNeed === null ? t('adviceBlendNo') : t('adviceBlend', { pct: Math.ceil(blendNeed * 20) * 5 })]
      : []),
    // Mixing in water that is saltier than the main water only adds salt.
    ...(inputs.blend && blendNeed === 0 && inputs.ec2 > inputs.ecw && inputs.share > 0 ? [t('adviceBlendWorse')] : []),
  ];

  // One sentence for the 5-year outlook. It follows the same decision as the advice below (alreadyOk /
  // feasible), so the two never disagree. Red only when even the recommended plan stays under 70%
  // (the same cut-off as the crop list).
  const cropName = crop.name[lang];
  const summary = result.alreadyOk
    ? end.cur.yield >= 99.5
      ? { tone: 'good' as const, Icon: CheckCircle2, text: t('sumGood', { crop: cropName }) }
      : { tone: 'good' as const, Icon: CheckCircle2, text: t('sumRecovering', { crop: cropName, cur: pct(end.cur.yield) }) }
    : end.cur.yield >= 99.5
      ? { tone: 'good' as const, Icon: CheckCircle2, text: t('sumNearly', { crop: cropName }) }
      : result.feasible || end.rec.yield >= 70
        ? {
            tone: 'warn' as const,
            Icon: Droplets,
            text: t(end.rec.yield >= 99.5 ? 'sumFixable' : 'sumPartial', { crop: cropName, cur: pct(end.cur.yield), rec: pct(end.rec.yield) }),
          }
        : { tone: 'bad' as const, Icon: AlertTriangle, text: t('sumHard', { crop: cropName, rec: pct(end.rec.yield) }) };

  const litresNow = inputs.litres.trim() === '' ? NaN : Number(inputs.litres);
  const moreLitres = result.alreadyOk ? null : extraLitres(litresNow, result.extraWaterPct);

  // Read the advice aloud with the phone's own voice (no download, works offline where the phone has a voice).
  // Spoken one sentence at a time: some phones stop a long utterance after about 15 seconds.
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  const speakRun = useRef(0);
  const stopSpeaking = () => {
    speakRun.current += 1;
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(false);
  };
  useEffect(() => () => { speakRun.current += 1; if (canSpeak) window.speechSynthesis.cancel(); }, [canSpeak]);
  useEffect(() => { stopSpeaking(); setNoVoice(false); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const onSpeak = async () => {
    if (!canSpeak) return;
    if (speaking) return stopSpeaking();
    const synth = window.speechSynthesis;
    const run = ++speakRun.current;
    setSpeaking(true);
    // Phones often load their voices a moment after the page opens.
    let voices = synth.getVoices();
    if (voices.length === 0) {
      await new Promise<void>((done) => {
        const end = () => { synth.removeEventListener('voiceschanged', end); done(); };
        synth.addEventListener('voiceschanged', end);
        setTimeout(end, 1500);
      });
      voices = synth.getVoices();
    }
    if (run !== speakRun.current) return;
    const voice = pickVoice(voices, lang);
    setNoVoice(!voice && voices.length > 0);
    const text = speakableText([advice.text, t('cropLimit', { crop: crop.name[lang], n: num(crop.a, 1) }), ...extraAdvice].join(' '), lang);
    const sentences = splitSentences(text);
    synth.cancel();
    sentences.forEach((sentence, i) => {
      const u = new SpeechSynthesisUtterance(sentence);
      u.lang = voice?.lang.replace('_', '-') ?? (lang === 'ar' ? 'ar-AE' : 'en-GB');
      if (voice) u.voice = voice;
      if (i === sentences.length - 1) u.onend = () => { if (run === speakRun.current) setSpeaking(false); };
      u.onerror = () => { if (run === speakRun.current) setSpeaking(false); };
      synth.speak(u);
    });
    if (sentences.length === 0) setSpeaking(false);
  };

  return (
    <div>
      <FarmReport
        crop={crop}
        ecwInput={inputs.ecw}
        ecw={ecw}
        blend={inputs.blend ? { share: inputs.share, ec: inputs.ec2 } : null}
        lf={inputs.lf}
        soil={soilNum != null && Number.isFinite(soilNum) ? soilNum : null}
        result={result}
        advice={advice.text}
        extraAdvice={extraAdvice}
      />
      <div className="print:hidden">
      <SectionTitle icon={<Sprout className="size-5" />} title={t('farmTitle')} intro={t('farmIntro')} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        {/* ---------- inputs ---------- */}
        <Card className="order-2 p-5 lg:sticky lg:top-24 lg:order-1">
          <span id="farm-inputs" className="block scroll-mt-24" aria-hidden="true" />
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="text-sm font-semibold" htmlFor="ecw">{t('waterEC')}</label>
            <HelpButton k="ec" open={help === 'ec'} onToggle={(k) => setHelp((h) => (h === k ? null : k))} label={t('helpOpenFor', { field: t('waterEC') })} />
          </div>
          <HelpText k="ec" open={help === 'ec'} text={t(HELP_TEXT.ec)} />
          <div className="flex items-center gap-3">
            <input
              id="ecw"
              type="range"
              min={0.5}
              max={20}
              step={0.1}
              value={inputs.ecw}
              onChange={(e) => update({ ecw: Number(e.target.value) })}
              className="h-2 flex-1"
              aria-valuetext={`${num(inputs.ecw, 1)} ${unit}`}
            />
            <div className="flex w-28 items-center rounded-xl border border-line bg-bg pe-2 focus-within:border-brand">
              <input
                type="number"
                inputMode="decimal"
                min={0.5}
                max={20}
                step={0.1}
                value={ecwText ?? inputs.ecw}
                onChange={(e) => {
                  setEcwText(e.target.value);
                  const v = e.target.value.trim() === '' ? NaN : Number(e.target.value);
                  if (Number.isFinite(v) && v >= 0.5 && v <= 20) update({ ecw: v });
                }}
                onBlur={() => {
                  const v = ecwText == null || ecwText.trim() === '' ? NaN : Number(ecwText);
                  if (Number.isFinite(v)) update({ ecw: clamp(v, 0.5, 20) });
                  setEcwText(null);
                }}
                aria-label={t('waterEC')}
                className="w-full bg-transparent px-2.5 py-2 text-base font-semibold tabular-nums focus:outline-none"
              />
              <span className="text-xs text-muted">{unit}</span>
            </div>
          </div>
          <p className="hint">{t('waterHint')}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-muted">{t('srcPicks')}</span>
            {[
              { label: t('srcOldWell'), ec: 7 },
              { label: t('srcDeepWell'), ec: 14 },
            ].map((p) => (
              <button
                key={p.ec}
                type="button"
                aria-pressed={inputs.ecw === p.ec && !ecwText}
                onClick={() => { setEcwText(null); update({ ecw: p.ec }); }}
                className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition ${inputs.ecw === p.ec ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-bg hover:border-brand/50'}`}
              >
                {p.label} {unit}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">{t('srcNote')}</p>
          <details className="group mt-2 rounded-xl border border-line bg-bg px-3 py-2 text-sm">
            <summary className="cursor-pointer font-semibold text-brand">{t('ecHelp')}</summary>
            <p className="mt-2 text-sm font-semibold">{t('meterTitle')}</p>
            <ol className="mt-1.5 space-y-1.5">
              {(['meter1', 'meter2', 'meter3', 'meter4'] as const).map((k, i) => (
                <li key={k} className="flex gap-2 text-xs leading-relaxed">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-[11px] font-bold text-brand">{i + 1}</span>
                  {t(k)}
                </li>
              ))}
            </ol>
            <p className="mt-2 text-xs leading-relaxed text-muted">{t('meterTip')}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{t('meterLab')}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                min={0}
                value={tds}
                onChange={(e) => setTds(e.target.value)}
                aria-label={t('meterReading')}
                placeholder={t('meterReading')}
                className="input min-w-0 flex-1 basis-28 py-2"
              />
              <select value={meterUnit} onChange={(e) => setMeterUnit(e.target.value as MeterUnit)} aria-label={t('meterUnit')} className="input w-auto py-2 text-sm">
                <option value="us">{t('unitUs')}</option>
                <option value="ms">{t('unitMs')}</option>
                <option value="tds">{t('unitTds')}</option>
              </select>
              <button type="button" disabled={tdsEC == null} onClick={() => tdsEC != null && update({ ecw: tdsEC })} className="btn-soft shrink-0">
                {t('useValue', { ec: tdsEC != null ? num(tdsEC, 1) : '–' })}
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">{t('meterSource')}</p>
          </details>

          <div className="mt-4 rounded-xl border border-line bg-bg p-3">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">
              {t('blendToggle')}
              <input type="checkbox" checked={inputs.blend} onChange={(e) => update({ blend: e.target.checked })} className="size-5 accent-[rgb(var(--brand))]" />
            </label>
            {inputs.blend && (
              <div className="mt-3 space-y-3">
                <p className="text-xs leading-relaxed text-muted">{t('blendHint')}</p>
                <div>
                  <label className="label" htmlFor="ec2">{t('blendEC')} · <b className="tabular-nums text-ink">{num(inputs.ec2, 1)} {unit}</b></label>
                  <input id="ec2" type="range" min={0.1} max={10} step={0.1} value={inputs.ec2} onChange={(e) => update({ ec2: Number(e.target.value) })} className="h-2 w-full" aria-valuetext={`${num(inputs.ec2, 1)} ${unit}`} />
                </div>
                <div>
                  <label className="label" htmlFor="share">{t('blendShare')} · <b className="tabular-nums text-ink">{pct(inputs.share)}</b></label>
                  <input id="share" type="range" min={0} max={100} step={5} value={inputs.share} onChange={(e) => update({ share: Number(e.target.value) })} className="h-2 w-full" aria-valuetext={pct(inputs.share)} />
                </div>
                <p className="rounded-lg bg-brand-soft px-3 py-2 text-sm font-bold text-brand">{t('blendResult', { ec: num(ecw, 1) })}</p>
              </div>
            )}
          </div>

          <fieldset className="mt-5">
            <legend className="label">{t('crop')}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
              {CROPS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={c.id === inputs.cropId}
                  onClick={() => update({ cropId: c.id })}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-start text-sm font-semibold transition ${
                    c.id === inputs.cropId ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-bg hover:border-brand/50'
                  }`}
                >
                  {c.name[lang]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="mb-2 flex w-full items-center justify-between gap-2 text-sm font-semibold">
              {t('leaching')}
              <HelpButton k="leaching" open={help === 'leaching'} onToggle={(k) => setHelp((h) => (h === k ? null : k))} label={t('helpOpenFor', { field: t('leaching') })} />
            </legend>
            <HelpText k="leaching" open={help === 'leaching'} text={t(HELP_TEXT.leaching)} />
            <div className="grid grid-cols-3 gap-2">
              {LF_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={inputs.lf === o.value}
                  onClick={() => update({ lf: o.value })}
                  className={`flex min-h-16 flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition ${
                    inputs.lf === o.value ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-bg hover:border-brand/50'
                  }`}
                >
                  <span className="text-sm font-semibold leading-tight">{t(o.label)}</span>
                  <span className="mt-0.5 text-[11px] text-muted">{t('lfAbout', { n: Math.round(o.value * 100) })}</span>
                </button>
              ))}
            </div>
            <p className="hint">{t('leachingHint')}</p>
          </fieldset>

          <div className="mb-2 mt-5 flex items-center justify-between gap-2">
            <label className="text-sm font-semibold" htmlFor="soil">{t('soilEC')}</label>
            <HelpButton k="soil" open={help === 'soil'} onToggle={(k) => setHelp((h) => (h === k ? null : k))} label={t('helpOpenFor', { field: t('soilEC') })} />
          </div>
          <HelpText k="soil" open={help === 'soil'} text={t(HELP_TEXT.soil)} />
          <div className="flex items-center rounded-xl border border-line bg-bg pe-3 focus-within:border-brand">
            <input
              id="soil"
              type="number"
              inputMode="decimal"
              min={0}
              max={40}
              step={0.1}
              value={inputs.soil}
              onChange={(e) => update({ soil: e.target.value })}
              placeholder={num(ecw, 1)}
              className="w-full bg-transparent px-3 py-2.5 text-base tabular-nums focus:outline-none"
            />
            <span className="text-xs text-muted">{unit}</span>
          </div>
          <p className="hint">{t('soilHint')}</p>
        </Card>

        {/* ---------- results ---------- */}
        <div className="order-1 grid min-w-0 gap-5 lg:order-2">
          <div
            className={`flex items-start gap-3 rounded-2xl border p-4 ${summary.tone === 'good' ? 'border-good/30 bg-good/10' : summary.tone === 'bad' ? 'border-bad/30 bg-bad/10' : 'border-accent/40 bg-accent/15'}`}
          >
            <summary.Icon className={`mt-0.5 size-6 shrink-0 ${summary.tone === 'good' ? 'text-good' : summary.tone === 'bad' ? 'text-bad' : 'text-brand'}`} />
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{t('sumLabel')}</p>
              <p className="mt-0.5 text-[15px] font-semibold leading-snug">{summary.text}</p>
            </div>
          </div>
          <Card className="overflow-hidden">
            <SoilScene
              current={cur}
              recommended={rec}
              cropId={crop.id}
              rtl={dir === 'rtl'}
              labels={{ current: `${t('currentShort')} · ${pct(cur.yield)}`, recommended: `${t('recommendedShort')} · ${pct(rec.yield)}` }}
              ariaLabel={t('sceneLabel')}
            />
            <div className="flex items-center gap-3 border-t border-line px-4 py-3">
              <button type="button" onClick={onPlay} className="btn-primary min-w-28">
                {playing ? <Pause className="size-4" /> : year >= 5 ? <RotateCcw className="size-4" /> : <Play className="size-4" />}
                {playing ? t('pause') : year >= 5 ? t('replay') : t('play')}
              </button>
              <input
                type="range"
                min={0}
                max={5}
                step={0.01}
                value={year}
                onChange={(e) => {
                  setPlaying(false);
                  setYear(Number(e.target.value));
                }}
                aria-label={t('year')}
                aria-valuetext={t('yearOf', { n: whole })}
                className="h-2 min-w-0 flex-1"
              />
              <span className="shrink-0 text-sm text-muted">
                {t('year')} <b className="text-lg tabular-nums text-ink">{num(whole)}</b>
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 pb-3 text-[11px] text-muted">
              <div className="flex flex-1 items-center gap-2">
                <span>{t('legendLow')}</span>
                <span className="h-1.5 max-w-40 flex-1 rounded-full bg-gradient-to-r from-[#8b5a2b] via-[#c9a67a] to-[#f4f1ea] rtl:bg-gradient-to-l" />
                <span>{t('legendHigh')}</span>
              </div>
              <span className="hidden sm:inline">{t('dragHint')}</span>
            </div>
            <div className="border-t border-line px-4 py-3 lg:hidden">
              <button type="button" onClick={() => document.getElementById('farm-inputs')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="btn-soft w-full">
                <Pencil className="size-4" /> {t('editInputs')}
              </button>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            {[
              { key: 'current' as const, s: cur, tone: 'bad' as const },
              { key: 'recommended' as const, s: rec, tone: 'good' as const },
            ].map(({ key, s, tone }) => (
              <Card key={key} className="p-4 sm:p-5">
                <h3 className={`text-sm font-bold ${tone === 'bad' ? 'text-bad' : 'text-good'}`}>{t(key)}</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Stat label={t('salt')} value={`${num(s.ECe, 1)}`} sub={<span className="text-xs text-muted">{unit}</span>} />
                  <Stat label={t('yield')} value={pct(s.yield)} tone={tone} />
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-brand-soft">
                  <div className={`h-full rounded-full transition-[width] ${tone === 'bad' ? 'bg-bad' : 'bg-good'}`} style={{ width: `${s.yield}%` }} />
                </div>
              </Card>
            ))}
          </div>
          <div className="-mt-3">
            <button
              type="button"
              onClick={() => setHelp((h) => (h === 'salt' ? null : 'salt'))}
              aria-expanded={help === 'salt'}
              aria-controls="help-salt"
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-xs font-semibold ${help === 'salt' ? 'text-brand' : 'text-muted hover:text-brand'}`}
            >
              <HelpCircle className="size-4" /> {t('helpOpenFor', { field: t('salt') })}
            </button>
            <HelpText k="salt" open={help === 'salt'} text={t(HELP_TEXT.salt)} />
          </div>

          <Card className="p-5">
            <h3 className="text-sm font-bold text-muted">{t('advice')}</h3>
            <div className="mt-2 flex gap-3">
              <advice.Icon className={`mt-0.5 size-6 shrink-0 ${advice.tone === 'good' ? 'text-good' : advice.tone === 'bad' ? 'text-bad' : 'text-brand'}`} />
              <p className="text-base font-semibold leading-snug sm:text-lg sm:font-bold">{advice.text}</p>
            </div>
            <ul className="mt-4 space-y-1.5 text-sm text-muted">
              <li>{t('cropLimit', { crop: crop.name[lang], n: num(crop.a, 1) })}</li>
              {extraAdvice.map((a, i) => (
                <li key={a} className={i === extraAdvice.length - 1 && blendNeed !== 0 ? 'font-semibold text-ink' : ''}>{a}</li>
              ))}
            </ul>
            {!result.alreadyOk && result.extraWaterPct > 0 && (
              <div className="mt-4 rounded-xl border border-line bg-bg p-3">
                <label className="label" htmlFor="litres">{t('litresLabel')}</label>
                <input
                  id="litres"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={inputs.litres}
                  onChange={(e) => update({ litres: e.target.value.slice(0, 12) })}
                  className="input py-2"
                />
                <p className="hint">{t('litresHint')}</p>
                {moreLitres != null && (
                  <p className="mt-2 rounded-lg bg-brand-soft px-3 py-2 text-sm font-bold text-brand">
                    {t('litresMore', { n: num(moreLitres), total: num(litresNow + moreLitres) })}
                  </p>
                )}
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {canSpeak && (
                <button type="button" onClick={() => void onSpeak()} aria-pressed={speaking} className="btn-soft">
                  {speaking ? <Square className="size-4" /> : <Volume2 className="size-4" />} {speaking ? t('stopReading') : t('readAloud')}
                </button>
              )}
              <button type="button" onClick={onShare} className="btn-soft">
                <Share2 className="size-4" /> {t('share')}
              </button>
              <button type="button" onClick={onShareImage} className="btn-soft">
                <ImageDown className="size-4" /> {t('shareImage')}
              </button>
              <button type="button" onClick={() => window.print()} className="btn-soft">
                <Printer className="size-4" /> {t('printReport')}
              </button>
              <a href={MODEL_URL} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                <Info className="size-4" /> {t('howItWorks')}
              </a>
            </div>
            {noVoice && <p role="status" className="mt-2 text-sm text-ink-soft">{t('noVoice')}</p>}
            <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">{t('disclaimer')}</p>
          </Card>

          <Card className="p-5">
            <h3 className="flex items-center gap-2 font-bold"><Sprout className="size-5 text-brand" /> {t('growTitle')}</h3>
            <p className="mt-1 text-sm text-muted">{t('growIntro')}</p>
            <ul className="mt-4 space-y-2">
              {fits.map((f) => {
                const selected = f.crop.id === inputs.cropId;
                const tone = (y: number) => (y >= 90 ? 'text-good' : y >= 70 ? 'text-brand' : 'text-bad');
                return (
                  <li key={f.crop.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => { update({ cropId: f.crop.id }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition ${selected ? 'border-brand bg-brand-soft' : 'border-line bg-bg hover:border-brand/50'}`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{f.crop.name[lang]}</span>
                        {selected && <span className="text-[11px] font-semibold text-brand">{t('growSelected')}</span>}
                      </span>
                      <span className="text-end text-xs text-muted">
                        {t('growNow')} <b className={`text-sm tabular-nums ${tone(f.current)}`}>{pct(f.current)}</b>
                      </span>
                      <span className="w-24 text-end text-xs text-muted">
                        {t('growRec')} <b className={`text-sm tabular-nums ${tone(f.recommended)}`}>{pct(f.recommended)}</b>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
          <WellHistory
            currentEC={inputs.ecw}
            onUse={(ec) => { update({ ecw: Math.min(20, Math.max(0.5, ec)) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          />
          <InstallCard />
        </div>
      </div>
      </div>
    </div>
  );
}

type HelpKey = 'ec' | 'leaching' | 'soil' | 'salt';
const HELP_TEXT: Record<HelpKey, StringKey> = { ec: 'helpEC', leaching: 'helpLeaching', soil: 'helpSoil', salt: 'helpSalt' };

/** A small "?" button next to a label; the explanation opens right below it. */
function HelpButton({ k, open, onToggle, label }: { k: HelpKey; open: boolean; onToggle: (k: HelpKey) => void; label: string }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(k)}
      aria-expanded={open}
      aria-controls={`help-${k}`}
      aria-label={label}
      className={`-my-2 grid size-9 shrink-0 place-items-center rounded-full transition ${open ? 'text-brand' : 'text-muted hover:text-brand'}`}
    >
      <HelpCircle className="size-4" />
    </button>
  );
}

function HelpText({ k, open, text }: { k: HelpKey; open: boolean; text: string }) {
  if (!open) return null;
  return (
    <p id={`help-${k}`} className="mb-2 rounded-lg bg-brand-soft px-3 py-2 text-xs leading-relaxed text-ink">
      {text}
    </p>
  );
}
