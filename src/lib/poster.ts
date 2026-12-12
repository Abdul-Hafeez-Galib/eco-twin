// A printable QR poster (A4 portrait) for a place: scanning it opens the report form already pinned there.
// Drawn on the phone; the QR code holds only the portal link with the place's coordinates.
import qrcode from 'qrcode-generator';

export interface PosterSpec {
  title: string;
  lines: string[];
  place: string;
  url: string;
  footer: string;
  rtl: boolean;
}

const W = 1240; // A4 at 150 dpi
const H = 1754;
const COLORS = { bg: '#ffffff', brand: '#255e4e', soft: '#e6efe9', ink: '#1c2623', muted: '#5f6b66' };

/** QR modules (true = dark) for a text, with medium error correction so a scuffed print still scans. */
export function qrMatrix(text: string): boolean[][] {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

export async function renderPoster(spec: PosterSpec): Promise<Blob> {
  const font = spec.rtl ? '"IBM Plex Sans Arabic", Inter, sans-serif' : 'Inter, "IBM Plex Sans Arabic", sans-serif';
  await Promise.all(['400', '700', '800'].map((w) => document.fonts?.load(`${w} 40px ${font}`).catch(() => undefined)));

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('canvas');
  g.direction = spec.rtl ? 'rtl' : 'ltr';
  g.textAlign = 'center';

  g.fillStyle = COLORS.bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = COLORS.brand;
  g.fillRect(0, 0, W, 230);

  g.fillStyle = '#ffffff';
  g.font = `800 76px ${font}`;
  fitText(g, spec.title, W / 2, 140, W - 140);

  g.fillStyle = COLORS.ink;
  g.font = `700 56px ${font}`;
  fitText(g, spec.place, W / 2, 340, W - 140);

  // QR code, centred, with a quiet zone of 4 modules.
  const m = qrMatrix(spec.url);
  const n = m.length;
  const box = 760;
  const cell = Math.floor(box / (n + 8));
  const size = cell * (n + 8);
  const x0 = (W - size) / 2;
  const y0 = 420;
  g.fillStyle = COLORS.soft;
  g.fillRect(x0 - 24, y0 - 24, size + 48, size + 48);
  g.fillStyle = '#ffffff';
  g.fillRect(x0, y0, size, size);
  g.fillStyle = '#000000';
  for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (m[r]![col]) g.fillRect(x0 + (col + 4) * cell, y0 + (r + 4) * cell, cell, cell);

  g.fillStyle = COLORS.ink;
  g.font = `400 40px ${font}`;
  spec.lines.forEach((line, i) => fitText(g, line, W / 2, y0 + size + 110 + i * 62, W - 160));

  g.fillStyle = COLORS.muted;
  g.font = `400 30px ${font}`;
  fitText(g, spec.footer, W / 2, H - 70, W - 140);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'));
}

/** Draw one line, shrinking the font a little if it is too wide. */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number) {
  const base = g.font;
  let px = Number(/(\d+)px/.exec(base)?.[1] ?? 40);
  while (g.measureText(text).width > maxW && px > 20) {
    px -= 2;
    g.font = base.replace(/\d+px/, `${px}px`);
  }
  g.fillText(text, x, y);
  g.font = base;
}
