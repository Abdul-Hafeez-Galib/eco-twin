import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, PhoneCall, Camera, CheckCircle2, Clock, Flame, Info, Leaf, LocateFixed, MapPin, MapPinPlus, Megaphone, QrCode, Send, Share2, Trash2, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { StringKey } from '../../i18n/strings';
import { useData, submitReport, type SubmitResult } from '../../lib/data';
import { useRoute } from '../../lib/route';
import { preparePhoto } from '../../lib/image';
import { CATEGORIES, CATEGORY_COLORS, inArea, type Category, type Report } from '../../lib/types';
import { Card, SectionTitle, Segmented } from '../../components/ui';
import { MapView } from './MapView';
import { ContactList } from '../../components/ContactList';
import { MANGROVE_SITES } from '../../lib/mangroves';
import { renderPoster } from '../../lib/poster';
import { shareImage } from '../../lib/card';
import { linkTo } from '../../lib/route';
import { nearestPlace } from '../../lib/places';
import { ALERT_CONTACTS, alertShare, coordsText } from '../../lib/alert';
import { shareText } from '../../lib/share';

const catKey = (c: Category) => `cat_${c}` as StringKey;

// Problems that may need the authorities, not only volunteers: show tap-to-call numbers.
const URGENT = ALERT_CONTACTS;

const WARN_MSGS = new Set<StringKey>(['outsideArea', 'outsideAreaYou', 'locationFail', 'locationDenied', 'locationRough']);

export default function ReportPage() {
  const { t, lang, num, date } = useI18n();
  const data = useData();
  const { params } = useRoute();
  const [mode, setMode] = useState<'pins' | 'heat'>('pins');
  const [filter, setFilter] = useState<Category | 'all'>('all');
  const [selected, setSelected] = useState<string | null>(null);

  // form
  const presetCat = params.get('cat');
  const [category, setCategory] = useState<Category>((CATEGORIES as readonly string[]).includes(presetCat ?? '') ? (presetCat as Category) : 'litter');
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);
  const [locMsg, setLocMsg] = useState<StringKey>('tapMap');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoFail, setPhotoFail] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SubmitResult | 'noLocation' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [geoFocus, setGeoFocus] = useState<{ lat: number; lng: number; zoom: number } | null>(null);
  const linkFocus = useMemo(() => {
    // Links like #/report?at=23.65,53.70 come from outside, so accept only real points inside Al Dhafra.
    const parts = params.get('at')?.split(',') ?? [];
    if (parts.length !== 2 || parts.some((p) => p.trim() === '')) return null;
    const [lat, lng] = parts.map(Number) as [number, number];
    return Number.isFinite(lat) && Number.isFinite(lng) && inArea(lat, lng) ? { lat, lng, zoom: 13 } : null;
  }, [params]);
  const focus = geoFocus ?? linkFocus;
  const warnMsg = WARN_MSGS.has(locMsg);

  useEffect(() => {
    if (presetCat && (CATEGORIES as readonly string[]).includes(presetCat)) setCategory(presetCat as Category);
  }, [presetCat]);

  const all: Report[] = useMemo(() => [...data.reports, ...data.mine], [data.reports, data.mine]);
  const shown = useMemo(() => all.filter((r) => filter === 'all' || r.category === filter), [all, filter]);
  const sel = selected ? all.find((r) => r.id === selected) : null;
  const [siteId, setSiteId] = useState<string | null>(null);
  const site = siteId ? MANGROVE_SITES.find((m) => m.id === siteId) : undefined;

  // A printable QR poster: scanning it opens this page with the place already pinned.
  const [posterState, setPosterState] = useState<'idle' | 'busy' | 'fail'>('idle');
  const makePoster = (p: { lat: number; lng: number }, placeName?: string) => {
    if (posterState === 'busy') return;
    setPosterState('busy');
    const at = `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
    const url = linkTo('report', { at, pin: '1' });
    void renderPoster({
      title: t('posterTitle'),
      place: placeName ?? t('posterNear', { place: nearestPlace(p, lang) }),
      lines: [t('posterLine1'), t('posterLine2')],
      url,
      footer: `${t('appName')} · ${t('appRegion')} · ${new URL(url).host}`,
      rtl: lang === 'ar',
    })
      .then((blob) => shareImage(blob, 'eco-twin-qr-poster.png', t('posterShare'), url))
      .then(() => setPosterState('idle'), () => setPosterState('fail'));
  };

  const pick = (rawLat: number, rawLng: number) => {
    setSelected(null);
    setSiteId(null);
    // Check the rounded point: that is what is sent, and the database checks it again.
    const lat = +rawLat.toFixed(5);
    const lng = +rawLng.toFixed(5);
    if (!inArea(lat, lng)) {
      setPicked(null); // never send an earlier pin by mistake
      setLocMsg('outsideArea');
      return;
    }
    setPicked({ lat, lng });
    setLocMsg('locationSet');
    setResult(null);
    setLastSent(null);
  };

  // A QR poster link (#/report?at=…&pin=1) opens the form with that place already pinned.
  const wantPin = params.get('pin') === '1';
  useEffect(() => {
    if (wantPin && linkFocus) pick(linkFocus.lat, linkFocus.lng);
  }, [wantPin, linkFocus]);

  const locate = () => {
    if (!navigator.geolocation) return setLocMsg('locationFail');
    setLocMsg('locating');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const { latitude: lat, longitude: lng, accuracy } = p.coords;
        if (!inArea(lat, lng)) return setLocMsg('outsideAreaYou');
        pick(lat, lng);
        setGeoFocus({ lat, lng, zoom: accuracy > 500 ? 12 : 15 });
        // A fix worse than 500 m is common indoors; ask the person to check the pin.
        if (accuracy > 500) setLocMsg('locationRough');
      },
      (err) => setLocMsg(err.code === err.PERMISSION_DENIED ? 'locationDenied' : 'locationFail'),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoFail(false);
    try {
      setPhoto(await preparePhoto(file));
    } catch {
      setPhoto(null);
      setPhotoFail(true); // for example a HEIC file the browser can't open
      if (fileRef.current) fileRef.current.value = '';
    } finally {
      setPhotoBusy(false);
    }
  };

  // The last report sent from this phone, so the person can alert the right people straight away.
  const [lastSent, setLastSent] = useState<{ lat: number; lng: number; category: Category } | null>(null);
  const [copied, setCopied] = useState(false);
  const canCopy = typeof navigator !== 'undefined' && Boolean(navigator.clipboard);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!picked) {
      setResult('noLocation');
      return;
    }
    setSending(true);
    const r = await submitReport({
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      lat: picked.lat,
      lng: picked.lng,
      category,
      description: description.trim().slice(0, 500),
      photo,
    });
    setSending(false);
    setResult(r);
    setCopied(false);
    if (r === 'rejected') return; // keep what they entered so they can fix it and try again
    setLastSent({ lat: picked.lat, lng: picked.lng, category });
    setPicked(null);
    setDescription('');
    setPhoto(null);
    setLocMsg('tapMap');
    if (fileRef.current) fileRef.current.value = '';
  };

  const resultMsg: Record<NonNullable<typeof result>, { key: StringKey; tone: string; Icon: typeof Info }> = {
    sent: { key: 'sent', tone: 'text-good bg-good/10', Icon: CheckCircle2 },
    queued: { key: 'queued', tone: 'text-ink bg-accent/15', Icon: Clock },
    local: { key: 'savedLocal', tone: 'text-ink bg-accent/15', Icon: Clock },
    noLocation: { key: 'noLocation', tone: 'text-bad bg-bad/10', Icon: MapPin },
    rejected: { key: 'rejected', tone: 'text-bad bg-bad/10', Icon: AlertTriangle },
  };

  return (
    <div>
      <SectionTitle icon={<Megaphone className="size-5" />} title={t('reportsTitle')} intro={t('reportsIntro')} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        {/* ---------- map ---------- */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
            <Segmented
              label={t('showMap')}
              value={mode}
              onChange={setMode}
              options={[
                { value: 'pins', label: t('pins'), icon: <MapPin className="size-4" /> },
                { value: 'heat', label: t('heatmap'), icon: <Flame className="size-4" /> },
              ]}
            />
            <select value={filter} onChange={(e) => setFilter(e.target.value as Category | 'all')} aria-label={t('category')} className="input order-last w-full py-2 text-sm sm:order-none sm:w-auto sm:min-w-0 sm:max-w-56 sm:flex-1">
              <option value="all">{t('catAll')}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{t(catKey(c))}</option>
              ))}
            </select>
            <span className="ms-auto inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
              <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLORS.mangrove, boxShadow: '0 0 0 2px #bbf7d0' }} aria-hidden="true" />
              {t('mangroveSites')}
            </span>
            <span className="text-sm font-semibold text-muted">{t('reportCount', { n: shown.length })}</span>
          </div>

          <div className="relative h-[min(62vh,560px)] min-h-[340px]">
            {shown.length === 0 && !sel && !site && !picked && (
              <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center">
                <div className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl border border-line bg-card/95 p-3 shadow-card backdrop-blur">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                    <MapPinPlus className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{t('emptyMapTitle')}</p>
                    <p className="text-xs leading-snug text-muted">{t('emptyMapText')}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-primary shrink-0 px-3 py-2 text-xs"
                    onClick={() => {
                      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      locate();
                    }}
                  >
                    {t('emptyMapAction')}
                  </button>
                </div>
              </div>
            )}
            <MapView lang={lang} reports={shown} mode={mode} picked={picked} focus={focus} onPick={pick}
              onSelect={(id) => {
                setSiteId(null);
                setSelected(id);
              }}
              onSiteSelect={(id) => {
                setSelected(null);
                setSiteId(id);
              }}
              ariaLabel={t('showMap')} />
            {site && (
              <div className="absolute inset-x-3 bottom-3 z-10 sm:inset-x-auto sm:start-3 sm:w-80">
                <Card className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl text-white" style={{ background: CATEGORY_COLORS.mangrove }}>
                      <Leaf className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold">{site.name[lang]}</h3>
                      <p className="text-xs font-semibold text-good">{t('mangroveSite')}</p>
                    </div>
                    <button type="button" onClick={() => setSiteId(null)} aria-label={t('close')} className="grid size-8 place-items-center rounded-full hover:bg-bg">
                      <X className="size-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{t('mangroveApprox')}</p>
                  <p className="mt-1 text-xs text-muted">
                    {t('sourceLabel')}:{' '}
                    {site.sources.map((src, i) => (
                      <span key={src.url}>
                        {i > 0 && ' · '}
                        <a href={src.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">{src.host}</a>
                      </span>
                    ))}
                  </p>
                  <button
                    type="button"
                    className="btn-soft mt-3 w-full"
                    onClick={() => {
                      setCategory('mangrove');
                      pick(site.lat, site.lng);
                      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                  >
                    <Megaphone className="size-4" /> {t('mangroveReport')}
                  </button>
                  <button type="button" className="btn-ghost mt-2 w-full" onClick={() => makePoster(site, site.name[lang])} disabled={posterState === 'busy'}>
                    <QrCode className="size-4" /> {posterState === 'busy' ? t('posterMaking') : t('posterButton')}
                  </button>
                </Card>
              </div>
            )}
            {sel && (
              <div className="absolute inset-x-3 bottom-3 z-10 sm:inset-x-auto sm:start-3 sm:w-80">
                <Card className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-1 size-3 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[sel.category] }} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold">{t(catKey(sel.category))}</h3>
                      <p className="text-xs text-muted">
                        {date(sel.createdAt)}
                        {sel.pending && ` · ${t('pending')}`}
                      </p>
                    </div>
                    <button type="button" onClick={() => setSelected(null)} aria-label={t('close')} className="grid size-8 place-items-center rounded-full hover:bg-bg">
                      <X className="size-4" />
                    </button>
                  </div>
                  {sel.description && <p className="mt-2 text-sm leading-relaxed" dir="auto">{sel.description}</p>}
                  {sel.photoUrl && <img src={sel.photoUrl} alt="" loading="lazy" className="mt-3 max-h-44 w-full rounded-xl object-cover" />}
                </Card>
              </div>
            )}
          </div>

          {(!data.connected || !data.online) && (
            <p className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-xs text-muted">
              <Info className="size-4 shrink-0" />
              {!data.connected ? t('notConnected') : t('offlineMap')}
            </p>
          )}
        </Card>

        {/* ---------- form ---------- */}
        <Card className="p-5 lg:sticky lg:top-24">
          <form ref={formRef} onSubmit={onSubmit} noValidate>
            <h2 className="text-lg font-bold">{t('newReport')}</h2>

            <fieldset className="mt-4">
              <legend className="label">{t('category')}</legend>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                    className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-start text-[13px] font-semibold leading-tight transition ${
                      category === c ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-bg hover:border-brand/50'
                    }`}
                  >
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[c] }} />
                    {t(catKey(c))}
                  </button>
                ))}
              </div>
              {URGENT[category] && (
                <div className="mt-3 rounded-xl border border-bad/30 bg-bad/5 px-3 py-2" role="note">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-bad">
                    <PhoneCall className="size-4" /> {t('callNow')}
                  </p>
                  <ContactList only={URGENT[category]} />
                </div>
              )}
            </fieldset>

            <div className="mt-5">
              <span className="label">{t('location')}</span>
              <button type="button" onClick={locate} className="btn-ghost w-full">
                <LocateFixed className="size-4 text-brand" /> {t('useMyLocation')}
              </button>
              <p className={`hint flex items-center gap-1.5 ${warnMsg ? 'font-semibold text-bad' : picked ? 'font-semibold text-good' : ''}`} role="status">
                {warnMsg ? <AlertTriangle className="size-3.5 shrink-0" /> : picked ? <CheckCircle2 className="size-3.5" /> : <MapPin className="size-3.5" />}
                {t(locMsg)}
                {picked && <span className="font-normal text-muted tabular-nums" dir="ltr">({num(picked.lat, 4)}, {num(picked.lng, 4)})</span>}
              </p>
              {picked && (
                <button type="button" onClick={() => makePoster(picked)} disabled={posterState === 'busy'} className="disabled:opacity-60 mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-brand hover:bg-brand-soft">
                  <QrCode className="size-4" /> {posterState === 'busy' ? t('posterMaking') : t('posterButton')}
                </button>
              )}
              {posterState === 'fail' && <p className="hint font-semibold text-bad" role="alert">{t('posterFail')}</p>}
            </div>

            <div className="mt-5">
              <label className="label" htmlFor="desc">
                {t('description')} <span className="font-normal text-muted">({t('optional')})</span>
              </label>
              <textarea id="desc" rows={3} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} dir="auto" className="input resize-y" />
              <p className="hint">{t('descHint')}</p>
            </div>

            <div className="mt-5">
              <span className="label">
                {t('photo')} <span className="font-normal text-muted">({t('optional')})</span>
              </span>
              <input ref={fileRef} id="photo" type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void onPhoto(e.target.files?.[0])} />
              {photo ? (
                <div className="relative">
                  <img src={photo} alt="" className="max-h-48 w-full rounded-xl object-cover" />
                  <div className="absolute end-2 top-2 flex gap-2">
                    <label htmlFor="photo" className="btn cursor-pointer bg-card/95 text-ink shadow-card">
                      <Camera className="size-4" /> {t('changePhoto')}
                    </label>
                    <button type="button" onClick={() => { setPhoto(null); if (fileRef.current) fileRef.current.value = ''; }} className="btn bg-card/95 text-bad shadow-card" aria-label={t('removePhoto')}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <label htmlFor="photo" className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line bg-bg text-sm font-semibold text-muted transition hover:border-brand/50 hover:text-brand">
                  <Camera className="size-6" />
                  {t('photo')}
                </label>
              )}
              {photoBusy && <p className="hint font-semibold" role="status">{t('photoPreparing')}</p>}
              {photoFail && <p className="hint font-semibold text-bad" role="alert">{t('photoFail')}</p>}
              <p className="hint">{t('photoHint')}</p>
            </div>

            <button type="submit" disabled={sending || photoBusy} className="btn-primary mt-6 w-full text-base">
              <Send className="size-4 rtl:-scale-x-100" />
              {sending ? t('sending') : t('submit')}
            </button>

            {result && (
              <p role="status" className={`mt-3 flex gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${resultMsg[result].tone}`}>
                {(() => {
                  const { Icon } = resultMsg[result];
                  return <Icon className="mt-0.5 size-4 shrink-0" />;
                })()}
                {t(resultMsg[result].key)}
              </p>
            )}
            {lastSent && (result === 'sent' || result === 'queued' || result === 'local') && (() => {
              const near = t('posterNear', { place: nearestPlace(lastSent, lang) });
              const what = t(catKey(lastSent.category));
              const tels = ALERT_CONTACTS[lastSent.category];
              const share = alertShare(lastSent, what, near);
              return (
                <div className="mt-3 rounded-2xl border border-line bg-bg p-4" aria-live="polite">
                  <p className="flex items-center gap-2 font-bold"><Megaphone className="size-4 text-brand" /> {t('alertTitle')}</p>
                  <p className="mt-1 text-sm leading-snug text-muted">{tels ? t('alertCall') : t('alertShareOnly')}</p>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-soft px-3 py-2">
                    <MapPin className="size-4 shrink-0 text-brand" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted">{t('alertPlace')} · {near}</p>
                      <p className="font-bold tabular-nums" dir="ltr">{coordsText(lastSent)}</p>
                    </div>
                    {canCopy && <button
                      type="button"
                      className="min-h-9 shrink-0 rounded-full px-3 text-xs font-semibold text-brand hover:bg-card"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`${near} (${coordsText(lastSent)}) ${share.url}`).then(() => setCopied(true), () => undefined);
                      }}
                    >
                      {copied ? t('alertCopied') : t('alertCopy')}
                    </button>}
                  </div>
                  {tels && <ContactList only={tels} />}
                  <button type="button" className="btn-soft mt-3 w-full" onClick={() => void shareText(share.text, share.url)}>
                    <Share2 className="size-4" /> {t('alertShare')}
                  </button>
                </div>
              );
            })()}
            {data.queue.length > 0 && <p className="hint mt-3">{t('queueCount', { n: data.queue.length })}</p>}
          </form>
        </Card>
      </div>
    </div>
  );
}
