// Draws a branded square image (1080 x 1080) for sharing on WhatsApp and social apps.
// Everything is drawn on the phone: no server, no tracking.

export interface CardStat {
  label: string;
  value: string;
  tone?: 'good' | 'bad' | 'ink';
}

export interface CardSpec {
  title: string;
  subtitle?: string;
  stats: CardStat[];
  footer: string;
  rtl: boolean;
}

const SIZE = 1080;
const COLORS = { bg: '#f6f3ec', brand: '#255e4e', ink: '#1c2623', muted: '#5f6b66', good: '#277d5c', bad: '#b5532f', card: '#ffffff' };

export async function renderCard(spec: CardSpec): Promise<Blob> {
  const font = spec.rtl ? '"IBM Plex Sans Arabic", Inter, sans-serif' : 'Inter, "IBM Plex Sans Arabic", sans-serif';
  await Promise.all(
    ['400', '700', '800'].map((w) => document.fonts?.load(`${w} 40px ${font}`).catch(() => undefined)),
  );

  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const g = c.getContext('2d');
  if (!g) throw new Error('canvas');
  g.direction = spec.rtl ? 'rtl' : 'ltr';
  g.textAlign = 'start';
  g.textBaseline = 'alphabetic';
  const x0 = spec.rtl ? SIZE - 80 : 80; // start edge

  // background and header band
  g.fillStyle = COLORS.bg;
  g.fillRect(0, 0, SIZE, SIZE);
  g.fillStyle = COLORS.brand;
  g.fillRect(0, 0, SIZE, 300);
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.font = `700 34px ${font}`;
  g.fillText(spec.footer.split('·')[0]!.trim(), x0, 100);
  g.fillStyle = '#ffffff';
  g.font = `800 64px ${font}`;
  wrap(g, spec.title, x0, 190, SIZE - 160, 74, 2);
  if (spec.subtitle) {
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = `400 32px ${font}`;
    g.fillText(spec.subtitle, x0, 272);
  }

  // stat cards, two per row
  const cols = 2;
  const gap = 32;
  const w = (SIZE - 160 - gap) / cols;
  const h = 230;
  spec.stats.slice(0, 4).forEach((s, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = spec.rtl ? SIZE - 80 - (col + 1) * w - col * gap : 80 + col * (w + gap);
    const top = 360 + row * (h + gap);
    g.fillStyle = COLORS.card;
    roundRect(g, left, top, w, h, 32);
    g.fill();
    const sx = spec.rtl ? left + w - 40 : left + 40;
    g.fillStyle = COLORS.muted;
    g.font = `700 30px ${font}`;
    wrap(g, s.label, sx, top + 64, w - 80, 36, 2);
    g.fillStyle = COLORS[s.tone ?? 'ink'];
    g.font = `800 84px ${font}`;
    g.fillText(s.value, sx, top + h - 44, w - 80);
  });

  // footer
  g.fillStyle = COLORS.muted;
  g.font = `400 28px ${font}`;
  g.textAlign = 'center';
  g.fillText(spec.footer, SIZE / 2, SIZE - 60, SIZE - 120);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'));
}

/** Share the image through the phone's share sheet; on desktop, download it. */
export async function shareCard(spec: CardSpec, fileName: string, text: string, url: string): Promise<void> {
  return shareImage(await renderCard(spec), fileName, text, url);
}

/** Share a PNG through the phone's share sheet; on desktop (or if sharing is refused), download it. */
export async function shareImage(blob: Blob, fileName: string, text: string, url: string): Promise<void> {
  const file = new File([blob], fileName, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `${text} ${url}` });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Word-wrap text onto up to `maxLines` lines. */
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines: number) {
  const words = text.split(/\s+/);
  let line = '';
  let n = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y + n * lh);
      n++;
      if (n >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line) g.fillText(line, x, y + n * lh);
}
