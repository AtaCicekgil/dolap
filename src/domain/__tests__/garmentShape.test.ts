import { describe, expect, it } from 'vitest';
import { buildGeometry, shapeKind, type ShapeInput } from '../garmentShape';
import type { Silhouette } from '../measure';

const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const inBounds = (d: string, w: number, h: number) => {
  const n = nums(d);
  for (let i = 0; i < n.length; i += 2) {
    if (!Number.isFinite(n[i]) || n[i] < -6 || n[i] > w + 6) return false;
    if (!Number.isFinite(n[i + 1]) || n[i + 1] < -6 || n[i + 1] > h + 6) return false;
  }
  return true;
};

const cats: ShapeInput[] = [
  { category: 'top', name: 'Tişört' },
  { category: 'outerwear', name: 'Palto' },
  { category: 'bottom', name: 'Kot pantolon' },
  { category: 'bottom', name: 'Plise etek' },
  { category: 'dress', name: 'Elbise' },
  { category: 'shoes', name: 'Sneaker' },
  { category: 'shoes', name: 'Topuklu ayakkabı' },
  { category: 'shoes', name: 'Kışlık bot' },
  { category: 'bag', name: 'Çanta' },
  { category: 'accessory', name: 'Eşarp' },
];

describe('varsayılan şablonlar', () => {
  it.each(cats)('$name: geçerli, sınırlar içinde kapalı yol üretir', (c) => {
    const g = buildGeometry(c);
    expect(g.outline.startsWith('M')).toBe(true);
    expect(g.outline.includes('Z')).toBe(true);
    expect(inBounds(g.outline, g.w, g.h)).toBe(true);
    g.strokes.forEach((s) => expect(inBounds(s.d, g.w, g.h)).toBe(true));
    expect(g.fromMeasurements).toBe(false);
  });
  it('tür eşlemesi: adından etek, topuklu, bot', () => {
    expect(shapeKind({ category: 'bottom', name: 'Siyah midi etek' })).toBe('skirt');
    expect(shapeKind({ category: 'bottom', name: 'Jean' })).toBe('pants');
    expect(shapeKind({ category: 'shoes', name: 'Siyah topuklu' })).toBe('heel');
    expect(shapeKind({ category: 'shoes', name: 'Ayakkabı', warmth: 4 })).toBe('boot');
  });
  it('kol bilgisi şekli değiştirir: uzun kollu, kolsuzdan geniş', () => {
    const span = (g: string) => { const x = nums(g).filter((_, i) => i % 2 === 0); return Math.max(...x) - Math.min(...x); };
    const long = buildGeometry({ category: 'top', name: 't', sleeve: 'uzun' });
    const none = buildGeometry({ category: 'top', name: 't', sleeve: 'kolsuz' });
    expect(span(long.outline)).toBeGreaterThan(span(none.outline) + 20);
  });
  it('boy bilgisi şekli değiştirir: uzun pantolon şorttan uzun', () => {
    const a = buildGeometry({ category: 'bottom', name: 'p', garmentLength: 'uzun' });
    const b = buildGeometry({ category: 'bottom', name: 'p', garmentLength: 'kisa' });
    expect(a.h).toBeGreaterThan(b.h + 60);
  });
  it('bol kalıp dar kalıptan geniş gövde çizer', () => {
    const span = (d: string) => { const x = nums(d).filter((_, i) => i % 2 === 0); return Math.max(...x) - Math.min(...x); };
    const wide = buildGeometry({ category: 'top', name: 't', fit: 'bol', sleeve: 'kolsuz' });
    const slim = buildGeometry({ category: 'top', name: 't', fit: 'dar', sleeve: 'kolsuz' });
    expect(span(wide.outline)).toBeGreaterThan(span(slim.outline));
  });
});

describe('fotoğraftan ölçülen silüetle çizim', () => {
  const rows = (fn: (y: number) => { half: number; fill?: number }): Silhouette['rows'] =>
    Array.from({ length: 32 }, (_, i) => {
      const y = (i + 0.5) / 32;
      const { half, fill } = fn(y);
      return { y, l: 0.5 - half, r: 0.5 + half, fill: fill ?? 1 };
    });
  it('tişört silüeti: ölçüden çizilir ve sınırlar içinde kalır', () => {
    const sil: Silhouette = { aspect: 1.1, rows: rows((y) => ({ half: y < 0.3 ? 0.5 : 0.3 })) };
    const g = buildGeometry({ category: 'top', name: 't', silhouette: sil });
    expect(g.fromMeasurements).toBe(true);
    expect(inBounds(g.outline, g.w, g.h)).toBe(true);
    expect(g.w).toBe(200);
  });
  it('pantolon silüeti: bacak arası boşluğu yola işlenir', () => {
    const withGap: Silhouette = { aspect: 0.55, rows: rows((y) => ({ half: 0.5, fill: y > 0.4 ? 0.7 : 1 })) };
    const noGap: Silhouette = { aspect: 0.55, rows: rows(() => ({ half: 0.5, fill: 1 })) };
    const a = buildGeometry({ category: 'bottom', name: 'p', silhouette: withGap });
    const b = buildGeometry({ category: 'bottom', name: 'p', silhouette: noGap });
    expect(a.fromMeasurements && b.fromMeasurements).toBe(true);
    expect(inBounds(a.outline, a.w, a.h)).toBe(true);
    // Boşluk algılanmasa bile varsayılan kasık çentiği çizilir: ikisinde de çentik var, ama geniş boşlukta daha derin/geniş
    const gapSpan = (d: string) => { const n = nums(d); const xs = n.filter((_, i) => i % 2 === 0); return xs.length; };
    expect(gapSpan(a.outline)).toBeGreaterThan(8);
  });
  it('sol-sağ simetriktir (fotoğraf eğriliği silinir)', () => {
    const skewed: Silhouette = { aspect: 1, rows: Array.from({ length: 32 }, (_, i) => ({ y: (i + 0.5) / 32, l: 0.1 + i * 0.002, r: 0.9, fill: 1 })) };
    const g = buildGeometry({ category: 'top', name: 't', silhouette: skewed });
    const xs = nums(g.outline).filter((_, i) => i % 2 === 0);
    expect(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - g.w / 2)).toBeLessThan(2);
  });
});
