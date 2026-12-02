import { describe, expect, it } from 'vitest';
import { measureSilhouette } from '../measure';
import type { RgbaImage } from '../vision';

const W = 120, H = 160;
type Px = [number, number, number];
function make(fn: (x: number, y: number) => Px): RgbaImage {
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [r, g, b] = fn(x, y);
    const i = (y * W + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
  }
  return { width: W, height: H, data };
}
const BG: Px = [250, 250, 250];
const RED: Px = [200, 40, 50];

// Kısa kollu tişört: gövde + üstte iki yana taşan kollar
const tee = (x: number, y: number): Px =>
  (x >= 40 && x < 80 && y >= 30 && y < 120) || (x >= 20 && x < 100 && y >= 30 && y < 55) ? RED : BG;
// Pantolon: üst bel bloğu + iki bacak, arada boşluk
const pants = (x: number, y: number): Px =>
  (x >= 35 && x < 85 && y >= 20 && y < 60) || ((x >= 35 && x < 55) || (x >= 65 && x < 85)) && y >= 60 && y < 140 ? RED : BG;

describe('silüet ölçümü', () => {
  it('tişört: üst satırlar (kollar) alt satırlardan geniştir', () => {
    const s = measureSilhouette(make(tee))!;
    expect(s).not.toBeNull();
    const top = s.rows[3], bottom = s.rows[28];
    expect(top.r - top.l).toBeGreaterThan(0.9);
    expect(bottom.r - bottom.l).toBeLessThan(0.6);
    expect(s.rows).toHaveLength(32);
  });
  it('pantolon: bacak arası boşluğu alt satırlarda dolulukla görünür', () => {
    const s = measureSilhouette(make(pants))!;
    expect(s.rows[4].fill).toBeGreaterThan(0.9);
    expect(s.rows[28].fill).toBeLessThan(0.9);
    expect(s.aspect).toBeLessThan(0.7);
  });
  it('çıktı yalnızca küçük bir sayı listesidir (görüntü saklanmaz)', () => {
    const s = measureSilhouette(make(tee))!;
    expect(JSON.stringify(s).length).toBeLessThan(2500);
  });
  it('dağınık leke ana parçayı bozmaz', () => {
    const s = measureSilhouette(make((x, y) => (tee(x, y) === RED || (x >= 5 && x < 9 && y >= 140 && y < 144) ? RED : BG)))!;
    expect(s.aspect).toBeCloseTo(80 / 90, 1);
  });
  it('karmaşık arka planda null döner', () => {
    const noise = (x: number, y: number): Px => {
      const v = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      return [v * 255, ((v * 7) % 1) * 255, ((v * 13) % 1) * 255];
    };
    expect(measureSilhouette(make((x, y) => (tee(x, y) === RED ? RED : noise(x, y))))).toBeNull();
  });
});
