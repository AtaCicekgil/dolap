import { COLORS, COLOR_KEYS } from './colors';
import type { ColorKey, Pattern } from './types';

/**
 * Fotoğraftan renk, desen ve kırışıklık tahmini. Tamamen cihazda, ücretsiz, klasik görüntü işleme.
 * Bu BİR TAHMİNDİR: kullanıcı her zaman düzeltebilir. Eşikler sentetik görüntülerle ayarlandı;
 * gerçek fotoğraflarla kalibrasyon bekliyor (docs/PLAN.md, Aşama 2).
 */

export interface RgbaImage {
  width: number;
  height: number;
  /** RGBA, satır satır */
  data: Uint8Array | Uint8ClampedArray;
}

export type WrinkleLevel = 'smooth' | 'light' | 'heavy' | 'unknown';

export interface GarmentAnalysis {
  /** Yeterli parça pikseli bulunabildi mi? Değilse hiçbir alan güvenilmez. */
  usable: boolean;
  color: ColorKey;
  secondaryColor: ColorKey | null;
  colorConfidence: number;
  pattern: Pattern;
  patternConfidence: number;
  /** Çizgi/ekose için yön ve periyot (parça boyutuna oranla); desen yoksa null. */
  stripe: { orientation: 'h' | 'v' | 'both'; period: number } | null;
  wrinkle: WrinkleLevel;
  wrinkleScore: number;
  wrinkleConfidence: number;
  /** Kullanıcıya gösterilecek açıklamalar (arka plan, ışık vb.). */
  notes: string[];
}

// ---------------------------------------------------------------------------
// Renk uzayı
// ---------------------------------------------------------------------------
type Lab = [number, number, number];

const srgbToLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const labF = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

export function rgbToLab(r: number, g: number, b: number): Lab {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const x = (lr * 0.4124 + lg * 0.3576 + lb * 0.1805) / 0.95047;
  const y = lr * 0.2126 + lg * 0.7152 + lb * 0.0722;
  const z = (lr * 0.0193 + lg * 0.1192 + lb * 0.9505) / 1.08883;
  const fx = labF(x);
  const fy = labF(y);
  const fz = labF(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const dist = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const hexToRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const PALETTE: { key: ColorKey; lab: Lab }[] = COLOR_KEYS.map((key) => ({
  key,
  lab: rgbToLab(...hexToRgb(COLORS[key].hex)),
}));

export function nearestColor(lab: Lab): { key: ColorKey; distance: number } {
  let best = PALETTE[0];
  let bestD = Infinity;
  for (const p of PALETTE) {
    const d = dist(lab, p.lab);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { key: best.key, distance: bestD };
}

// ---------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

/** Integral görüntü: dikdörtgen toplamı O(1). */
function integral(values: Float64Array, w: number, h: number) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += values[y * w + x];
      I[(y + 1) * (w + 1) + (x + 1)] = I[y * (w + 1) + (x + 1)] + row;
    }
  }
  return I;
}
const boxSum = (I: Float64Array, w: number, x0: number, y0: number, x1: number, y1: number) =>
  I[(y1 + 1) * (w + 1) + (x1 + 1)] - I[y0 * (w + 1) + (x1 + 1)] - I[(y1 + 1) * (w + 1) + x0] + I[y0 * (w + 1) + x0];

function erode(mask: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (
        mask[i] && mask[i - 1] && mask[i + 1] && mask[i - w] && mask[i + w] &&
        mask[i - w - 1] && mask[i - w + 1] && mask[i + w - 1] && mask[i + w + 1]
      ) out[i] = 1;
    }
  }
  return out;
}

/** Çizgi/ekose tespiti için: profilin ortalama etrafında anlamlı geçiş sayısı. */
function crossings(profile: number[], minAmp: number): number {
  const valid = profile.filter((p) => !Number.isNaN(p));
  if (valid.length < 8) return 0;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  let state = 0;
  let n = 0;
  for (const p of valid) {
    const d = p - mean;
    if (d > minAmp && state !== 1) {
      if (state === -1) n++;
      state = 1;
    } else if (d < -minAmp && state !== -1) {
      if (state === 1) n++;
      state = -1;
    }
  }
  return n;
}

export interface Segmentation {
  labs: Lab[];
  region: Uint8Array;
  confFactor: number;
  /** Merkez dikdörtgenine düşüldü: gerçek bir parça sınırı yok. */
  usedFallback: boolean;
  /** Arka plandan farklı piksellerin oranı */
  fgFraction: number;
}

/** Kıyafeti arka plandan ayırır: çerçeveden arka plan rengi, beyaz dengesi, boşluk kapama, delik doldurma. */
export function segment(img: RgbaImage, notes: string[]): Segmentation {
  const { width: w, height: h, data } = img;
  const n = w * h;
  let usedFallback = false;
  // 1) Arka plan: çerçeve pikselleri
  const ring: number[][] = [];
  const ringIdx: number[] = [];
  const ringWidth = 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < ringWidth || y < ringWidth || x >= w - ringWidth || y >= h - ringWidth) {
        const i = y * w + x;
        ringIdx.push(i);
        ring.push([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
      }
    }
  }
  const bgRgb: [number, number, number] = [
    median(ring.map((p) => p[0])), median(ring.map((p) => p[1])), median(ring.map((p) => p[2])),
  ];

  // 2) Beyaz dengesi: arka plan nötr ve parlaksa, onu beyaza çek
  let gains: [number, number, number] = [1, 1, 1];
  const bgLab0 = rgbToLab(...bgRgb);
  const bgChroma = Math.hypot(bgLab0[1], bgLab0[2]);
  if (bgChroma < 14 && bgLab0[0] > 62) {
    gains = bgRgb.map((c) => Math.min(1.8, Math.max(0.75, 245 / Math.max(c, 1)))) as [number, number, number];
  }
  const labs: Lab[] = new Array(n);
  for (let i = 0; i < n; i++) {
    labs[i] = rgbToLab(
      Math.min(255, data[i * 4] * gains[0]),
      Math.min(255, data[i * 4 + 1] * gains[1]),
      Math.min(255, data[i * 4 + 2] * gains[2]),
    );
  }
  const bgLab = rgbToLab(
    Math.min(255, bgRgb[0] * gains[0]), Math.min(255, bgRgb[1] * gains[1]), Math.min(255, bgRgb[2] * gains[2]),
  );
  const ringSpread = ringIdx.reduce((a, i) => a + dist(labs[i], bgLab), 0) / ringIdx.length;

  // 3) Parça bölgesi
  const isBg = new Uint8Array(n);
  let fgCount = 0;
  for (let i = 0; i < n; i++) {
    if (dist(labs[i], bgLab) <= BG_DIST) isBg[i] = 1;
    else fgCount++;
  }
  let confFactor = 1;
  let region = new Uint8Array(n);

  const centerRegion = () => {
    const r = new Uint8Array(n);
    const x0 = Math.floor(w * 0.2), x1 = Math.ceil(w * 0.8), y0 = Math.floor(h * 0.2), y1 = Math.ceil(h * 0.8);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) r[y * w + x] = 1;
    return r;
  };

  const frac = fgCount / n;
  if (ringSpread >= 14) {
    region = centerRegion();
    usedFallback = true;
    confFactor = 0.6;
    notes.push('Arka plan düz değil; düz bir zeminde çekersen tahmin daha doğru olur.');
  } else if (frac < 0.06) {
    region = centerRegion();
    usedFallback = true;
    confFactor = 0.85;
    notes.push('Parça arka planla aynı tonda ya da kadrajı dolduruyor; renk orta bölgeden okundu.');
  } else {
    // İnce arka plan benzeri boşlukları (parçanın kenarına uzanan beyaz çizgiler vb.) iki yandan parçayla
    // çevriliyse parçaya kat. Bacak arası gibi geniş boşluklar (> maxGap) arka plan olarak kalır.
    const maxGap = Math.max(3, Math.round(0.045 * Math.min(w, h)));
    const fillRuns = (len: number, lines: number, at: (line: number, k: number) => number) => {
      for (let line = 0; line < lines; line++) {
        let k = 0;
        while (k < len) {
          if (!isBg[at(line, k)]) { k++; continue; }
          let e = k;
          while (e < len && isBg[at(line, e)]) e++;
          if (k > 0 && e < len && e - k <= maxGap) {
            for (let j = k; j < e; j++) fillMark[at(line, j)] = 1;
          }
          k = e;
        }
      }
    };
    const fillMark = new Uint8Array(n);
    fillRuns(w, h, (line, k) => line * w + k);
    fillRuns(h, w, (line, k) => k * w + line);
    for (let i = 0; i < n; i++) if (fillMark[i]) isBg[i] = 0;

    // Dış arka planı çerçeveden yayıl; içeride kalan arka plan benzeri pikseller parçaya dahil.
    const reached = new Uint8Array(n);
    const stack: number[] = [];
    for (const i of ringIdx) if (isBg[i] && !reached[i]) { reached[i] = 1; stack.push(i); }
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i - x) / w;
      if (x > 0 && isBg[i - 1] && !reached[i - 1]) { reached[i - 1] = 1; stack.push(i - 1); }
      if (x < w - 1 && isBg[i + 1] && !reached[i + 1]) { reached[i + 1] = 1; stack.push(i + 1); }
      if (y > 0 && isBg[i - w] && !reached[i - w]) { reached[i - w] = 1; stack.push(i - w); }
      if (y < h - 1 && isBg[i + w] && !reached[i + w]) { reached[i + w] = 1; stack.push(i + w); }
    }
    for (let i = 0; i < n; i++) region[i] = reached[i] ? 0 : 1;
    if (frac > 0.92) confFactor = 0.8;
  }

  return { labs, region, confFactor, usedFallback, fgFraction: frac };
}

// ---------------------------------------------------------------------------
// Ana analiz
// ---------------------------------------------------------------------------
const BG_DIST = 16; // arka plandan bu kadar farklı piksel = parça
const MIN_REGION = 200; // pikselden az ise güvenilmez
const SMOOTH_MAX = 0.015;
const LIGHT_MAX = 0.035;

export function analyzeImage(img: RgbaImage): GarmentAnalysis {
  const { width: w, height: h, data } = img;
  const n = w * h;
  const notes: string[] = [];
  const unusable: GarmentAnalysis = {
    usable: false, color: 'siyah', secondaryColor: null, colorConfidence: 0, pattern: 'duz', patternConfidence: 0, stripe: null,
    wrinkle: 'unknown', wrinkleScore: 0, wrinkleConfidence: 0, notes: ['Fotoğraf analiz edilemedi.'],
  };
  if (w < 16 || h < 16) return unusable;

  const { labs, region, confFactor } = segment(img, notes);

  const idx: number[] = [];
  for (let i = 0; i < n; i++) if (region[i]) idx.push(i);
  if (idx.length < MIN_REGION) return { ...unusable, notes: ['Parça fotoğrafta yeterince görünmüyor.'] };

  // 4) İki kümeli k-means (Lab): renk ve desen
  let c1: Lab = [100, 0, 0];
  let c2: Lab = [0, 0, 0];
  {
    let minL = Infinity, maxL = -Infinity, iMin = idx[0], iMax = idx[0];
    for (const i of idx) {
      if (labs[i][0] < minL) { minL = labs[i][0]; iMin = i; }
      if (labs[i][0] > maxL) { maxL = labs[i][0]; iMax = i; }
    }
    c1 = [...labs[iMin]] as Lab;
    c2 = [...labs[iMax]] as Lab;
  }
  const label = new Uint8Array(n); // 1 = c1, 2 = c2
  for (let iter = 0; iter < 8; iter++) {
    const s1 = [0, 0, 0], s2 = [0, 0, 0];
    let k1 = 0, k2 = 0;
    for (const i of idx) {
      const l = labs[i];
      if (dist(l, c1) <= dist(l, c2)) { label[i] = 1; s1[0] += l[0]; s1[1] += l[1]; s1[2] += l[2]; k1++; }
      else { label[i] = 2; s2[0] += l[0]; s2[1] += l[1]; s2[2] += l[2]; k2++; }
    }
    if (k1) c1 = [s1[0] / k1, s1[1] / k1, s1[2] / k1];
    if (k2) c2 = [s2[0] / k2, s2[1] / k2, s2[2] / k2];
  }
  const count1 = idx.filter((i) => label[i] === 1).length;
  const count2 = idx.length - count1;
  const share1 = count1 / idx.length;
  const separation = dist(c1, c2);
  // Gölge/kırışıklık parlaklığı değiştirir ama tonu değiştirmez; desen ise ton ya da çok büyük parlaklık farkı yaratır.
  const chroma = (l: Lab) => Math.hypot(l[1], l[2]);
  const hueDiff = (() => {
    if (chroma(c1) < 12 || chroma(c2) < 12) return 0;
    const d = Math.abs(Math.atan2(c1[2], c1[1]) - Math.atan2(c2[2], c2[1])) * (180 / Math.PI);
    return d > 180 ? 360 - d : d;
  })();
  const chromaticVsNeutral =
    (chroma(c1) > 25 && chroma(c2) < 12) || (chroma(c2) > 25 && chroma(c1) < 12);
  const looksLikePattern = hueDiff > 25 || Math.abs(c1[0] - c2[0]) > 35 || chromaticVsNeutral;
  const multi = separation > 24 && Math.min(share1, 1 - share1) > 0.15 && looksLikePattern;

  const bigC = share1 >= 0.5 ? c1 : c2;
  const smallC = share1 >= 0.5 ? c2 : c1;
  const bigShare = Math.max(share1, 1 - share1);
  const big = nearestColor(bigC);
  const small = nearestColor(smallC);

  // Renk güveni: palete yakınlık ve baskın küme payı
  let colorConfidence = Math.max(0, Math.min(1, 1 - big.distance / 45)) * (multi ? 0.8 + bigShare * 0.2 : 1) * confFactor;
  colorConfidence = Math.round(colorConfidence * 100) / 100;

  // 5) Desen
  let pattern: Pattern = 'duz';
  let stripe: GarmentAnalysis['stripe'] = null;
  let patternConfidence = Math.round(Math.min(1, 0.9 - (multi ? 0.5 : 0)) * confFactor * 100) / 100;
  if (multi) {
    // Satır/sütun profilleri: bir kümenin oranı çizgi boyunca ne kadar dalgalanıyor?
    const xs = idx.map((i) => i % w), ys = idx.map((i) => Math.floor(i / w));
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const rowP: number[] = [], colP: number[] = [];
    for (let y = minY; y <= maxY; y++) {
      let a = 0, t = 0;
      for (let x = minX; x <= maxX; x++) { const i = y * w + x; if (region[i]) { t++; if (label[i] === 1) a++; } }
      rowP.push(t >= 4 ? a / t : NaN);
    }
    for (let x = minX; x <= maxX; x++) {
      let a = 0, t = 0;
      for (let y = minY; y <= maxY; y++) { const i = y * w + x; if (region[i]) { t++; if (label[i] === 1) a++; } }
      colP.push(t >= 4 ? a / t : NaN);
    }
    const rc = crossings(rowP, 0.18);
    const cc = crossings(colP, 0.18);
    if (rc >= 3 && cc >= 3) {
      pattern = 'kareli'; patternConfidence = 0.55;
      stripe = { orientation: 'both', period: Math.min(0.5, 2 / Math.max(rc, cc)) };
    } else if (rc >= 3 || cc >= 3) {
      pattern = 'cizgili'; patternConfidence = 0.6;
      stripe = { orientation: rc >= 3 ? 'h' : 'v', period: Math.min(0.5, 2 / Math.max(rc, cc)) };
    }
    else { pattern = 'desenli'; patternConfidence = 0.4; }
    patternConfidence = Math.round(patternConfidence * confFactor * 100) / 100;
  }

  // 6) Kırışıklık: yalnızca tek renkli parçalarda (desen dokuyla karışır)
  let wrinkle: WrinkleLevel = 'unknown';
  let wrinkleScore = 0;
  let wrinkleConfidence = 0;
  if (pattern === 'duz' && confFactor >= 0.8) {
    const core = erode(erode(region, w, h), w, h);
    let coreN = 0;
    for (let i = 0; i < n; i++) coreN += core[i];
    if (coreN >= MIN_REGION) {
      const L = new Float64Array(n), M = new Float64Array(n);
      for (let i = 0; i < n; i++) { if (core[i]) { L[i] = labs[i][0]; M[i] = 1; } }
      const IL = integral(L, w, h), IM = integral(M, w, h);
      const meanBox = (x: number, y: number, r: number) => {
        const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(w - 1, x + r), y1 = Math.min(h - 1, y + r);
        const m = boxSum(IM, w, x0, y0, x1, y1);
        return m > 0 ? boxSum(IL, w, x0, y0, x1, y1) / m : 0;
      };
      let sumAbs = 0, sumL = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!core[i]) continue;
          sumAbs += Math.abs(meanBox(x, y, 2) - meanBox(x, y, 7));
          sumL += L[i];
        }
      }
      const energy = sumAbs / coreN;
      wrinkleScore = Math.round((energy / Math.max(sumL / coreN, 25)) * 10000) / 10000;
      wrinkle = wrinkleScore < SMOOTH_MAX ? 'smooth' : wrinkleScore < LIGHT_MAX ? 'light' : 'heavy';
      // Işık, gölge ve çözünürlük etkilediği için güven bilinçli olarak düşük tutulur.
      wrinkleConfidence = 0.5 * confFactor;
      notes.push('Kırışıklık, ışık ve gölgeden etkilenen bir tahmindir.');
    }
  } else if (pattern !== 'duz') {
    notes.push('Desenli parçalarda kırışıklık ölçülemez.');
  }

  return {
    usable: true,
    color: big.key,
    secondaryColor: multi ? small.key : null,
    colorConfidence,
    pattern,
    patternConfidence,
    stripe,
    wrinkle,
    wrinkleScore,
    wrinkleConfidence: Math.round(wrinkleConfidence * 100) / 100,
    notes,
  };
}

/** Kullanıcı arayüzü: ne kadar güvenle otomatik doldurulur? */
export const AUTOFILL_MIN_CONFIDENCE = 0.55;
