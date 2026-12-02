import { seeded } from './colorMath';
import type { Pattern } from './types';

export type PatternShape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; fill: string; opacity: number }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: string; opacity: number };

export interface PatternInput {
  pattern: Pattern;
  stripe?: { orientation: 'h' | 'v' | 'both'; period: number } | null;
  w: number;
  h: number;
  seed: string;
  color2: string;
  color3: string;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Fotoğraftan ölçülen desen türü/sıklığıyla, sıfırdan çizilen desen şekilleri. */
export function buildPattern(p: PatternInput): PatternShape[] {
  const out: PatternShape[] = [];
  const rnd = seeded(p.seed + p.pattern);
  if (p.pattern === 'duz') return out;

  if (p.pattern === 'cizgili' || p.pattern === 'kareli') {
    const orient = p.stripe?.orientation ?? (p.pattern === 'kareli' ? 'both' : 'h');
    const period = p.stripe?.period ?? 0.12;
    const stepH = clamp(period * p.h, 9, 42);
    const stepW = clamp(period * p.w, 9, 42);
    const thick = (s: number) => s * 0.45;
    if (orient === 'h' || orient === 'both') {
      for (let y = 0; y < p.h; y += stepH) out.push({ kind: 'rect', x: 0, y, w: p.w, h: thick(stepH), fill: p.color2, opacity: orient === 'both' ? 0.55 : 0.9 });
    }
    if (orient === 'v' || orient === 'both') {
      for (let x = 0; x < p.w; x += stepW) out.push({ kind: 'rect', x, y: 0, w: thick(stepW), h: p.h, fill: p.color2, opacity: orient === 'both' ? 0.55 : 0.9 });
    }
    return out;
  }

  if (p.pattern === 'cicekli') {
    const step = 34;
    for (let gy = step / 2; gy < p.h; gy += step) {
      for (let gx = step / 2; gx < p.w; gx += step) {
        const cx = gx + (rnd() - 0.5) * 14;
        const cy = gy + (rnd() - 0.5) * 14;
        const r = 3.4 + rnd() * 1.6;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + rnd() * 0.3;
          out.push({ kind: 'circle', cx: cx + Math.cos(a) * r * 1.2, cy: cy + Math.sin(a) * r * 1.2, r, fill: p.color2, opacity: 0.85 });
        }
        out.push({ kind: 'circle', cx, cy, r: r * 0.7, fill: p.color3, opacity: 0.95 });
      }
    }
    return out;
  }

  // desenli: serpiştirilmiş benekler
  const step = 20;
  for (let gy = 8; gy < p.h; gy += step) {
    for (let gx = 8 + ((gy / step) % 2 ? step / 2 : 0); gx < p.w; gx += step) {
      out.push({ kind: 'circle', cx: gx + (rnd() - 0.5) * 6, cy: gy + (rnd() - 0.5) * 6, r: 2.6 + rnd() * 1.8, fill: p.color2, opacity: 0.85 });
    }
  }
  return out;
}

export interface Fold { d: string; tone: 'light' | 'dark' }

/** Kırışıklık/kıvrım çizgileri. level: 0 hafif doku, 1 belirgin kırışık. */
export function buildFolds(w: number, h: number, seed: string, level: 0 | 1): Fold[] {
  const rnd = seeded(seed + 'fold');
  const n = level ? 9 : 2;
  const out: Fold[] = [];
  for (let i = 0; i < n; i++) {
    const x1 = w * (0.18 + rnd() * 0.64);
    const y1 = h * (0.22 + rnd() * 0.6);
    const len = (level ? 26 : 18) + rnd() * 22;
    const ang = (-0.5 + rnd()) * 1.2 + Math.PI / 2.4;
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;
    const bend = (rnd() - 0.5) * len * 0.7;
    const cxp = (x1 + x2) / 2 + bend;
    const cyp = (y1 + y2) / 2 - bend * 0.4;
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cxp.toFixed(1)} ${cyp.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    out.push({ d, tone: 'dark' });
    out.push({ d: d.replace(/(\d+\.\d)/g, (m) => (parseFloat(m) + 2.2).toFixed(1)), tone: 'light' });
  }
  return out;
}
