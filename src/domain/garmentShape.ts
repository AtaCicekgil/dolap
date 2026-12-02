import type { Silhouette } from './measure';
import type { Category, Fit, GarmentLength, Sleeve } from './types';

/**
 * Kıyafet nesnesinin geometrisi: fotoğraftan ölçülen silüetten ya da varsayılan şablondan,
 * SIFIRDAN çizilen vektör yollar. Fotoğraftan hiçbir piksel kullanılmaz.
 */
export type ShapeKind = 'top' | 'outer' | 'pants' | 'skirt' | 'dress' | 'sneaker' | 'heel' | 'boot' | 'bag' | 'accessory';

export interface ShapeInput {
  category: Category;
  name: string;
  fit?: Fit | null;
  garmentLength?: GarmentLength | null;
  sleeve?: Sleeve | null;
  warmth?: number;
  silhouette?: Silhouette | null;
}

export interface Stroke {
  d: string;
  kind: 'seam' | 'hem' | 'neck' | 'detail';
}

export interface Geometry {
  kind: ShapeKind;
  w: number;
  h: number;
  /** Dolgu için kapalı yol */
  outline: string;
  strokes: Stroke[];
  dots: { x: number; y: number; r: number }[];
  /** Fotoğraftan ölçülen silüetle mi çizildi? */
  fromMeasurements: boolean;
}

type Pt = [number, number];
const f = (n: number) => Math.round(n * 10) / 10;

/** Köşeleri yuvarlatılmış kapalı çokgen yolu. */
export function roundedPolygon(pts: Pt[], radius = 3): string {
  const n = pts.length;
  if (n < 3) return '';
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[(i - 1 + n) % n], c = pts[i], q = pts[(i + 1) % n];
    const l1 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const l2 = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1;
    const r = Math.min(radius, l1 / 2.2, l2 / 2.2);
    const a: Pt = [c[0] + ((p[0] - c[0]) / l1) * r, c[1] + ((p[1] - c[1]) / l1) * r];
    const b: Pt = [c[0] + ((q[0] - c[0]) / l2) * r, c[1] + ((q[1] - c[1]) / l2) * r];
    out.push(`${i === 0 ? 'M' : 'L'}${f(a[0])} ${f(a[1])} Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`);
  }
  return out.join(' ') + ' Z';
}

const line = (a: Pt, b: Pt) => `M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}`;
const curve = (a: Pt, c: Pt, b: Pt) => `M${f(a[0])} ${f(a[1])} Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`;
const mirror = (p: Pt, cx: number): Pt => [2 * cx - p[0], p[1]];

const isSkirtName = (n: string) => /etek/i.test(n);
const isHeelName = (n: string) => /topuklu|stiletto|ökçe|pump|platform/i.test(n);
const isBootName = (n: string) => /bot|çizme|boot/i.test(n);

export function shapeKind(i: ShapeInput): ShapeKind {
  switch (i.category) {
    case 'top': return 'top';
    case 'outerwear': return 'outer';
    case 'dress': return 'dress';
    case 'bottom': return isSkirtName(i.name) ? 'skirt' : 'pants';
    case 'shoes': return isHeelName(i.name) ? 'heel' : isBootName(i.name) || (i.warmth ?? 0) >= 4 ? 'boot' : 'sneaker';
    case 'bag': return 'bag';
    default: return 'accessory';
  }
}

// ---------------------------------------------------------------------------
// Silüetten çizim (fotoğraftan ölçülen genişlik profili)
// ---------------------------------------------------------------------------
interface Anchors {
  cx: number;
  /** Parçanın üst kenarının y değeri */
  topY: number;
  neckHalf: number;
  neckDepth: number;
  hemY: number;
  /** satır y (0–1) → tam genişlik */
  widthAt: (y: number) => number;
  crotchY?: number;
}

function fromSilhouette(kind: ShapeKind, sil: Silhouette): { pts: Pt[]; w: number; h: number; a: Anchors } {
  // Şablonlarla aynı ölçekte ve ortalı: çizim her zaman 200 genişliğindeki çerçevede durur.
  const H = kind === 'dress' ? 210 : kind === 'pants' ? 176 : 150;
  const W = Math.max(60, Math.min(188, H * sil.aspect));
  const Y0 = 14;
  const FW = 200;
  const cx = FW / 2;
  const rows = sil.rows;
  // Sol-sağ simetri: parçalar simetriktir; fotoğraf eğriliğini yok eder.
  const half = rows.map((r) => ((r.r - r.l) / 2) * W);
  const ys = rows.map((r) => Y0 + r.y * H);
  const fills = rows.map((r) => r.fill);

  // Boyun çıkıntısı (üst satırlarda ortada boşluk) ve bacak arası (alt satırlarda)
  let neckRows = 0;
  if (kind === 'top' || kind === 'outer' || kind === 'dress') {
    while (neckRows < Math.min(8, rows.length) && fills[neckRows] < 0.9) neckRows++;
  }
  let crotchIdx = -1;
  if (kind === 'pants') {
    for (let i = Math.floor(rows.length * 0.25); i < rows.length; i++) {
      if (fills[i] < 0.88) { crotchIdx = i; break; }
    }
  }

  const left: Pt[] = [];
  const right: Pt[] = [];
  left.push([cx - half[0], Y0]);
  right.push([cx + half[0], Y0]);
  rows.forEach((_, i) => {
    left.push([cx - half[i], ys[i]]);
    right.push([cx + half[i], ys[i]]);
  });
  left.push([cx - half[rows.length - 1], Y0 + H]);
  right.push([cx + half[rows.length - 1], Y0 + H]);

  const pts: Pt[] = [];
  // üst kenar (boyun)
  const neckHalf = neckRows > 0 ? Math.max(8, (1 - fills[0]) * half[0]) : Math.max(10, W * 0.1);
  const neckDepth = neckRows > 0 ? Math.max(Y0 + 8, ys[Math.min(neckRows, rows.length - 1)]) : Y0 + H * 0.08;
  const topEdge: Pt[] =
    kind === 'top' || kind === 'outer' || kind === 'dress'
      ? [[cx + neckHalf, Y0], [cx + neckHalf * 0.55, Y0 + (neckDepth - Y0) * 0.78], [cx, neckDepth], [cx - neckHalf * 0.55, Y0 + (neckDepth - Y0) * 0.78], [cx - neckHalf, Y0]]
      : [];

  // saat yönü: sol üstten başla
  pts.push(...left);

  let crotchY: number | undefined;
  if (kind === 'pants') {
    const last = rows.length - 1;
    const idx = crotchIdx >= 0 ? crotchIdx : Math.floor(rows.length * 0.45);
    crotchY = ys[idx];
    const gapAt = (i: number) => (crotchIdx >= 0 ? Math.max(3, (1 - fills[i]) * half[i]) : 3 + ((i - idx) / Math.max(1, last - idx)) * 5);
    // sol alt köşe → bacak arası sol kenar → kasık → sağ kenar → sağ alt köşe
    const gapLeft: Pt[] = [];
    const gapRight: Pt[] = [];
    for (let i = last; i >= idx; i--) {
      gapLeft.push([cx - gapAt(i), ys[i]]);
      gapRight.unshift([cx + gapAt(i), ys[i]]);
    }
    // alt kenarı bacak arasında aç
    const endG = gapAt(last);
    pts.push([cx - endG, Y0 + H], ...gapLeft.slice(1), [cx, crotchY], ...gapRight.slice(0, -1), [cx + endG, Y0 + H]);
    pts.push(...right.slice().reverse());
  } else {
    pts.push(...right.slice().reverse());
    if (topEdge.length) pts.push(...topEdge);
  }

  const totalH = Y0 + H + 12;
  // t: toplam yüksekliğe göre 0–1
  const widthAt = (t: number) => {
    const rel = (t * totalH - Y0) / H;
    const i = Math.max(0, Math.min(rows.length - 1, Math.round(rel * rows.length - 0.5)));
    return half[i] * 2;
  };
  return { pts, w: FW, h: totalH, a: { cx, topY: Y0, neckHalf, neckDepth, hemY: Y0 + H, widthAt, crotchY } };
}

// ---------------------------------------------------------------------------
// Varsayılan şablonlar (fotoğraf yokken ya da ölçülemediğinde)
// ---------------------------------------------------------------------------
function sleevePoints(kind: 'kolsuz' | 'kisa' | 'uzun', hb: number, cx: number): Pt[] {
  // Sol taraf, omuzdan koltuk altına
  const S: Pt = [cx - hb, 32];
  if (kind === 'kolsuz') return [S, [cx - hb + 5, 58], [cx - hb + 3, 84]];
  if (kind === 'kisa') return [S, [cx - hb - 26, 52], [cx - hb - 20, 76], [cx - hb, 84]];
  return [S, [cx - hb - 18, 48], [cx - hb - 34, 152], [cx - hb - 12, 154], [cx - hb, 92]];
}

function templateTop(kind: 'top' | 'outer' | 'dress', i: ShapeInput) {
  const cx = 100;
  const fit = i.fit ?? 'normal';
  const outer = kind === 'outer';
  const dress = kind === 'dress';
  const hb = ({ dar: 36, normal: 44, bol: 54 }[fit] + (outer ? 8 : 0)) * (dress ? 0.72 : 1);
  const sleeve = i.sleeve ?? (outer ? 'uzun' : dress ? 'kolsuz' : 'kisa');
  const len = i.garmentLength ?? 'orta';
  const hem = dress ? { kisa: 150, orta: 196, uzun: 236 }[len] : outer ? { kisa: 140, orta: 170, uzun: 192 }[len] : { kisa: 118, orta: 158, uzun: 184 }[len];
  const L: Pt[] = [[cx - 20, 22], ...sleevePoints(sleeve, hb, cx)];
  const neckHalf = dress ? 16 : 20;
  L[0] = [cx - neckHalf, 22];
  if (dress) {
    const waistHalf = hb - 6;
    const hemHalf = waistHalf + { kisa: 18, orta: 30, uzun: 38 }[len];
    L.push([cx - waistHalf, 98], [cx - hemHalf, hem]);
    const R = L.map((p) => mirror(p, cx)).reverse();
    const pts: Pt[] = [...L, ...R, [cx + 12, 34], [cx, 41], [cx - 12, 34]];
    const bodiceW = hb * 2;
    const widthAt = (t: number) => {
      const y = t * (hem + 10);
      return y <= 98 ? bodiceW : waistHalf * 2 + (hemHalf * 2 - waistHalf * 2) * Math.min(1, (y - 98) / Math.max(1, hem - 98));
    };
    return { pts, w: 200, h: hem + 10, a: { cx, topY: 22, neckHalf, neckDepth: 42, hemY: hem, widthAt } as Anchors };
  }
  L.push([cx - hb, hem]);
  const R = L.map((p) => mirror(p, cx)).reverse();
  const pts: Pt[] = [...L, ...R, [cx + 14, 36], [cx, 42], [cx - 14, 36]];
  return { pts, w: 200, h: hem + 8, a: { cx, topY: 22, neckHalf, neckDepth: 42, hemY: hem, widthAt: () => hb * 2 } as Anchors };
}

function templatePants(i: ShapeInput) {
  const cx = 100;
  const fit = i.fit ?? 'normal';
  const hw = { dar: 34, normal: 40, bol: 50 }[fit];
  const len = { kisa: 96, orta: 160, uzun: 194 }[i.garmentLength ?? 'uzun'];
  const crotch = Math.min(72, len - 24);
  const taper = { dar: 14, normal: 7, bol: 2 }[fit];
  const legW = { dar: 22, normal: 30, bol: 40 }[fit];
  const R0: Pt = [cx + hw, 10], R1: Pt = [cx + hw - taper, len], R2: Pt = [cx + hw - taper - legW, len], C: Pt = [cx + 2, crotch];
  const pts: Pt[] = [[cx - hw, 10], R0, R1, R2, C, mirror(C, cx), mirror(R2, cx), mirror(R1, cx)];
  return { pts, w: 200, h: len + 12, a: { cx, topY: 10, neckHalf: 0, neckDepth: 0, hemY: len, widthAt: () => hw * 2, crotchY: crotch } as Anchors, hw, taper, legW, len };
}

function templateSkirt(i: ShapeInput) {
  const cx = 100;
  const len = i.garmentLength ?? 'orta';
  const hemY = { kisa: 64, orta: 120, uzun: 170 }[len];
  const hemHalf = 34 + { kisa: 14, orta: 26, uzun: 34 }[len] + (i.fit === 'bol' ? 8 : 0);
  const pts: Pt[] = [[cx - 34, 10], [cx + 34, 10], [cx + hemHalf, hemY], [cx - hemHalf, hemY]];
  return { pts, w: 200, h: hemY + 12, hemHalf, hemY, a: { cx, topY: 10, neckHalf: 0, neckDepth: 0, hemY, widthAt: () => hemHalf * 2 } as Anchors };
}

// ---------------------------------------------------------------------------
// Süsler (yaka, dikiş, etek ucu…)
// ---------------------------------------------------------------------------
function decorate(kind: ShapeKind, g: { w: number; h: number; a: Anchors }, i: ShapeInput): { strokes: Stroke[]; dots: Geometry['dots'] } {
  const { cx, topY, neckHalf, neckDepth, hemY, widthAt, crotchY } = g.a;
  const strokes: Stroke[] = [];
  const dots: Geometry['dots'] = [];
  const hemYn = hemY / g.h;
  switch (kind) {
    case 'top':
    case 'outer':
    case 'dress': {
      strokes.push({ kind: 'neck', d: curve([cx - neckHalf * 0.92, topY + 3], [cx, neckDepth + 13], [cx + neckHalf * 0.92, topY + 3]) });
      const hw = widthAt(Math.min(0.94, hemYn - 0.03)) / 2;
      strokes.push({ kind: 'hem', d: line([cx - hw + 2, hemY - 9], [cx + hw - 2, hemY - 9]) });
      if (kind === 'outer') {
        strokes.push({ kind: 'seam', d: line([cx, neckDepth + 6], [cx, hemY]) });
        strokes.push({ kind: 'seam', d: line([cx - neckHalf * 0.9, topY + 2], [cx - 3, neckDepth + 44]) });
        strokes.push({ kind: 'seam', d: line([cx + neckHalf * 0.9, topY + 2], [cx + 3, neckDepth + 44]) });
        for (let k = 0; k < 3; k++) dots.push({ x: cx + 7, y: neckDepth + 64 + k * 30, r: 2.4 });
      }
      if (kind === 'dress') {
        const wy = topY + (hemY - topY) * 0.38;
        const ww = widthAt(wy / g.h) / 2;
        strokes.push({ kind: 'seam', d: line([cx - ww + 2, wy], [cx + ww - 2, wy]) });
      }
      break;
    }
    case 'pants': {
      const wb = topY + 14;
      const top = widthAt((topY + 4) / g.h) / 2;
      strokes.push({ kind: 'hem', d: line([cx - top + 1, wb], [cx + top - 1, wb]) });
      const cy = crotchY ?? hemY * 0.45;
      strokes.push({ kind: 'seam', d: curve([cx, wb], [cx + 2, (wb + cy) / 2], [cx - 1, cy - 6]) });
      strokes.push({ kind: 'seam', d: curve([cx - top + 3, wb + 2], [cx - top + 14, wb + 22], [cx - top + 24, wb + 4]) });
      strokes.push({ kind: 'seam', d: curve([cx + top - 3, wb + 2], [cx + top - 14, wb + 22], [cx + top - 24, wb + 4]) });
      const lw = widthAt((hemY - 4) / g.h) / 2;
      strokes.push({ kind: 'hem', d: line([cx - lw + 1, hemY - 9], [cx - 4, hemY - 9]) });
      strokes.push({ kind: 'hem', d: line([cx + 4, hemY - 9], [cx + lw - 1, hemY - 9]) });
      break;
    }
    case 'skirt': {
      const top = 34;
      strokes.push({ kind: 'hem', d: line([cx - top + 1, 22], [cx + top - 1, 22]) });
      const hh = widthAt(0.9) / 2;
      for (const k of [-0.55, -0.18, 0.18, 0.55]) strokes.push({ kind: 'seam', d: line([cx + k * top, 24], [cx + k * hh, hemY - 3]) });
      strokes.push({ kind: 'hem', d: line([cx - hh + 2, hemY - 8], [cx + hh - 2, hemY - 8]) });
      break;
    }
    default:
      break;
  }
  void i;
  return { strokes, dots };
}

// ---------------------------------------------------------------------------
// Ayakkabı, çanta, aksesuar: şablon
// ---------------------------------------------------------------------------
function accessoryShapes(kind: 'sneaker' | 'heel' | 'boot' | 'bag' | 'accessory'): Geometry {
  switch (kind) {
    case 'sneaker':
      return {
        kind, w: 220, h: 130, fromMeasurements: false, dots: [{ x: 96, y: 56, r: 2.2 }, { x: 112, y: 62, r: 2.2 }, { x: 128, y: 68, r: 2.2 }],
        outline: 'M20 104 L20 58 Q22 40 44 38 L84 40 Q100 62 128 70 Q176 78 198 98 Q206 108 196 112 L26 112 Q20 112 20 104 Z',
        strokes: [
          { kind: 'hem', d: 'M18 108 L204 108' },
          { kind: 'seam', d: 'M84 40 Q92 70 110 78' },
          { kind: 'seam', d: 'M150 80 Q168 88 178 100' },
          { kind: 'neck', d: 'M44 40 Q60 52 84 42' },
        ],
      };
    case 'heel':
      return {
        kind, w: 220, h: 130, fromMeasurements: false, dots: [],
        outline: 'M26 34 Q26 26 36 26 L66 30 Q96 70 150 90 Q198 100 206 114 Q206 122 196 122 L110 120 Q82 112 66 92 L52 92 L48 126 Q47 130 42 130 L34 130 Q28 130 28 124 Z',
        strokes: [
          { kind: 'seam', d: 'M66 30 Q70 58 90 84' },
          { kind: 'hem', d: 'M110 120 Q150 112 200 118' },
        ],
      };
    case 'boot':
      return {
        kind, w: 220, h: 150, fromMeasurements: false, dots: [{ x: 70, y: 40, r: 2.2 }, { x: 70, y: 56, r: 2.2 }, { x: 70, y: 72, r: 2.2 }],
        outline: 'M34 12 L84 12 L88 82 Q112 92 150 96 Q198 102 206 122 Q208 134 196 134 L36 134 Q28 134 28 126 L34 12 Z',
        strokes: [
          { kind: 'hem', d: 'M30 128 L206 128' },
          { kind: 'neck', d: 'M36 22 Q60 28 84 22' },
          { kind: 'seam', d: 'M88 82 Q64 84 34 96' },
        ],
      };
    case 'bag':
      return {
        kind, w: 200, h: 180, fromMeasurements: false, dots: [{ x: 100, y: 108, r: 5 }],
        outline: 'M30 70 L170 70 L184 160 Q184 170 174 170 L26 170 Q16 170 16 160 Z',
        strokes: [
          { kind: 'seam', d: 'M30 70 Q100 124 170 70' },
          { kind: 'hem', d: 'M22 156 L178 156' },
          { kind: 'detail', d: 'M64 70 Q64 18 100 18 Q136 18 136 70' },
        ],
      };
    default:
      return {
        kind: 'accessory', w: 200, h: 140, fromMeasurements: false, dots: [],
        outline: 'M18 28 Q100 74 182 28 L192 62 Q100 112 8 62 Z M118 84 L150 134 L172 120 L146 70 Z',
        strokes: [{ kind: 'seam', d: 'M18 40 Q100 86 182 40' }],
      };
  }
}

// ---------------------------------------------------------------------------
export function buildGeometry(input: ShapeInput): Geometry {
  const kind = shapeKind(input);
  if (kind === 'sneaker' || kind === 'heel' || kind === 'boot' || kind === 'bag' || kind === 'accessory') {
    return accessoryShapes(kind);
  }

  const sil = input.silhouette;
  if (sil && sil.rows.length >= 8) {
    const s = fromSilhouette(kind, sil);
    const d = decorate(kind, s, input);
    return { kind, w: f(s.w), h: f(s.h), outline: roundedPolygon(s.pts, 4), strokes: d.strokes, dots: d.dots, fromMeasurements: true };
  }

  const t =
    kind === 'pants' ? templatePants(input) : kind === 'skirt' ? templateSkirt(input) : templateTop(kind, input);
  const d = decorate(kind, t, input);
  return { kind, w: t.w, h: f(t.h), outline: roundedPolygon(t.pts, 4), strokes: d.strokes, dots: d.dots, fromMeasurements: false };
}
