import { useI18n } from '../../i18n/useI18n';
import type { Crop } from '../../lib/crops';
import type { Comparison } from '../../lib/model';

interface Props {
  crop: Crop;
  ecwInput: number;
  ecw: number;
  blend: { share: number; ec: number } | null;
  lf: number;
  soil: number | null;
  result: Comparison;
  advice: string;
  extraAdvice: string[];
}

/** Print-only summary of the simulation (hidden on screen). Opened with the browser's print / save as PDF. */
export function FarmReport({ crop, ecwInput, ecw, blend, lf, soil, result, advice, extraAdvice }: Props) {
  const { t, num, lang, date } = useI18n();
  const unit = t('dsm');
  const rows: [string, string][] = [
    [t('crop'), crop.name[lang]],
    [t('waterEC'), `${num(ecwInput, 1)} ${unit}`],
    ...(blend ? [[t('blendToggle'), `${t('reportBlend', { share: num(blend.share), ec: num(blend.ec, 1) })} = ${num(ecw, 1)} ${unit}`] as [string, string]] : []),
    [t('leaching'), t('lfAbout', { n: Math.round(lf * 100) })],
    [t('reportStartSoil'), soil != null ? `${num(soil, 1)} ${unit}` : `${num(result.startECe, 1)} ${unit} (${t('reportAssumed')})`],
  ];

  return (
    <article className="hidden text-[12pt] leading-relaxed text-black print:block">
      <header className="flex items-end justify-between border-b-2 border-black pb-2">
        <div>
          <p className="text-[10pt] font-semibold">{t('appName')} · {t('appRegion')}</p>
          <h1 className="text-[20pt] font-extrabold">{t('reportTitle')}</h1>
        </div>
        <p className="text-[10pt]">{t('reportDate', { date: date(new Date().toISOString()) })}</p>
      </header>

      <h2 className="mt-5 text-[13pt] font-bold">{t('reportInputs')}</h2>
      <table className="mt-1 w-full border-collapse text-[11pt]">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-b border-gray-300">
              <th className="w-1/2 py-1 text-start font-semibold">{k}</th>
              <td className="py-1">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-5 text-[13pt] font-bold">{t('advice')}</h2>
      <p className="mt-1 font-semibold">{advice}</p>
      <ul className="mt-1 list-disc ps-5 text-[11pt]">
        <li>{t('cropLimit', { crop: crop.name[lang], n: num(crop.a, 1) })}</li>
        {extraAdvice.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>

      <h2 className="mt-5 text-[13pt] font-bold">{t('reportYears')}</h2>
      <table className="mt-1 w-full border-collapse text-center text-[11pt]">
        <thead>
          <tr className="border-b-2 border-black">
            <th className="py-1">{t('year')}</th>
            <th className="py-1">{t('currentShort')} · {t('salt')} ({unit})</th>
            <th className="py-1">{t('currentShort')} · {t('yield')}</th>
            <th className="py-1">{t('recommendedShort')} · {t('salt')} ({unit})</th>
            <th className="py-1">{t('recommendedShort')} · {t('yield')}</th>
          </tr>
        </thead>
        <tbody>
          {result.current.map((c, i) => {
            const r = result.recommended[i]!;
            return (
              <tr key={c.year} className="border-b border-gray-300 tabular-nums">
                <td className="py-1">{num(c.year)}</td>
                <td className="py-1">{num(c.ECe, 1)}</td>
                <td className="py-1">{num(c.yield)}%</td>
                <td className="py-1">{num(r.ECe, 1)}</td>
                <td className="py-1">{num(r.yield)}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2 className="mt-5 text-[13pt] font-bold">{t('reportSources')}</h2>
      <p className="mt-1 text-[10pt]">{t('reportSourcesText')}</p>
      <p className="mt-3 border-t border-gray-400 pt-2 text-[10pt] font-semibold">{t('disclaimer')}</p>
    </article>
  );
}
