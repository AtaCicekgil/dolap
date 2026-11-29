import type { ColorKey } from './types';

interface ColorDef {
  label: string;
  hex: string;
  /** Nötr renkler her şeyle gider. */
  neutral: boolean;
  /** Renk çemberindeki açı (nötrlerde yok sayılır). */
  hue: number;
}

export const COLORS: Record<ColorKey, ColorDef> = {
  siyah: { label: 'Siyah', hex: '#1C1C1E', neutral: true, hue: 0 },
  beyaz: { label: 'Beyaz', hex: '#FFFFFF', neutral: true, hue: 0 },
  krem: { label: 'Krem', hex: '#F3E9D2', neutral: true, hue: 45 },
  bej: { label: 'Bej', hex: '#D8C3A5', neutral: true, hue: 35 },
  gri: { label: 'Gri', hex: '#9A9A9F', neutral: true, hue: 0 },
  kahve: { label: 'Kahverengi', hex: '#6F4E37', neutral: true, hue: 25 },
  camel: { label: 'Camel', hex: '#C19A6B', neutral: true, hue: 33 },
  jean: { label: 'Kot mavisi', hex: '#4F6D8F', neutral: true, hue: 212 },
  lacivert: { label: 'Lacivert', hex: '#1F2A52', neutral: true, hue: 228 },
  kirmizi: { label: 'Kırmızı', hex: '#D62828', neutral: false, hue: 0 },
  bordo: { label: 'Bordo', hex: '#7B1E3A', neutral: false, hue: 345 },
  pembe: { label: 'Pembe', hex: '#F28DB2', neutral: false, hue: 335 },
  turuncu: { label: 'Turuncu', hex: '#F4811F', neutral: false, hue: 28 },
  sari: { label: 'Sarı', hex: '#F7D23E', neutral: false, hue: 52 },
  hardal: { label: 'Hardal', hex: '#D4A017', neutral: false, hue: 44 },
  zeytin: { label: 'Zeytin yeşili', hex: '#707A38', neutral: false, hue: 72 },
  yesil: { label: 'Yeşil', hex: '#2E9E5B', neutral: false, hue: 140 },
  turkuaz: { label: 'Turkuaz', hex: '#1DB5B5', neutral: false, hue: 180 },
  mavi: { label: 'Mavi', hex: '#2F6FE0', neutral: false, hue: 218 },
  mor: { label: 'Mor', hex: '#7A3FB5', neutral: false, hue: 276 },
  lila: { label: 'Lila', hex: '#BFA2DB', neutral: false, hue: 280 },
};

export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];

const hueDistance = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

export type Harmony = 'nötr' | 'tek renk' | 'komşu tonlar' | 'zıt tonlar' | 'çatışan';

/**
 * İki rengin uyumu. Puan 0–100.
 * Nötr + herhangi renk: iyi. Aynı ton / komşu ton / tamamlayıcı: iyi. Diğerleri: zayıf.
 */
export function colorHarmony(a: ColorKey, b: ColorKey): { score: number; kind: Harmony } {
  const ca = COLORS[a];
  const cb = COLORS[b];
  if (a === b) return { score: 92, kind: 'tek renk' };
  if (ca.neutral || cb.neutral) {
    // Siyah-beyaz ve nötr-nötr çiftleri sorunsuz; bazı nötr çiftleri biraz zayıf.
    if (ca.neutral && cb.neutral) {
      const clash =
        (a === 'kahve' && b === 'siyah') || (a === 'siyah' && b === 'kahve') ||
        (a === 'lacivert' && b === 'siyah') || (a === 'siyah' && b === 'lacivert') ||
        (a === 'lacivert' && b === 'kahve') || (a === 'kahve' && b === 'lacivert');
      return { score: clash ? 55 : 88, kind: 'nötr' };
    }
    return { score: 90, kind: 'nötr' };
  }
  const d = hueDistance(ca.hue, cb.hue);
  if (d <= 40) return { score: 82, kind: 'komşu tonlar' };
  if (d >= 150) return { score: 78, kind: 'zıt tonlar' };
  return { score: 38, kind: 'çatışan' };
}
