import { describe, expect, it } from 'vitest';
import { analyzeImage, type RgbaImage } from '../vision';

type Px = [number, number, number];
const W = 96;
const H = 128;

/** Sentetik fotoğraf: her piksel için bir renk üreten fonksiyon. */
function make(fn: (x: number, y: number) => Px): RgbaImage {
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const [r, g, b] = fn(x, y);
      const i = (y * W + x) * 4;
      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
      data[i + 3] = 255;
    }
  }
  return { width: W, height: H, data };
}
const inShirt = (x: number, y: number) => x >= 24 && x < 72 && y >= 20 && y < 100;
// Deterministik "gürültü"
const noise = (x: number, y: number, amp: number) => (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1) * amp;

describe('renk tahmini', () => {
  it('beyaz zeminde kırmızı parça: kırmızı, düz, pürüzsüz', () => {
    const r = analyzeImage(make((x, y) => (inShirt(x, y) ? [214 + noise(x, y, 3), 40 + noise(y, x, 3), 40] : [250, 250, 250])));
    expect(r.usable).toBe(true);
    expect(r.color).toBe('kirmizi');
    expect(r.pattern).toBe('duz');
    expect(r.wrinkle).toBe('smooth');
    expect(r.colorConfidence).toBeGreaterThan(0.6);
  });
  it('açık gri zeminde siyah parça: siyah', () => {
    const r = analyzeImage(make((x, y) => (inShirt(x, y) ? [28, 28, 30] : [225, 225, 228])));
    expect(r.color).toBe('siyah');
  });
  it('loş (gri görünen) beyaz zeminde beyaz parça: beyaz dengesiyle beyaz', () => {
    const r = analyzeImage(make((x, y) => (inShirt(x, y) ? [200, 200, 200] : [150, 150, 150])));
    expect(r.color).toBe('beyaz');
  });
  it('kadrajı dolduran lacivert parça okunur', () => {
    const r = analyzeImage(make(() => [31, 42, 82]));
    expect(r.usable).toBe(true);
    expect(r.color).toBe('lacivert');
  });
});

describe('desen tahmini', () => {
  it('beyaz çizgili lacivert parça beyaz zeminde: çizgili ve lacivert', () => {
    const r = analyzeImage(
      make((x, y) => (inShirt(x, y) ? (y % 8 < 6 ? [31, 42, 82] : [250, 250, 250]) : [250, 250, 250])),
    );
    expect(r.pattern).toBe('cizgili');
    expect(r.color).toBe('lacivert');
  });
  it('ekose: kareli', () => {
    const r = analyzeImage(
      make((x, y) => (inShirt(x, y) ? ((y % 10 < 6) !== (x % 10 < 6) ? [140, 20, 40] : [30, 30, 40]) : [250, 250, 250])),
    );
    expect(['kareli', 'desenli']).toContain(r.pattern);
    expect(r.pattern).not.toBe('duz');
  });
  it('desenli parçada kırışıklık ölçülmez', () => {
    const r = analyzeImage(
      make((x, y) => (inShirt(x, y) ? (y % 8 < 6 ? [31, 42, 82] : [200, 60, 60]) : [250, 250, 250])),
    );
    expect(r.wrinkle).toBe('unknown');
  });
});

describe('kırışıklık tahmini', () => {
  const ripple = (amp: number) =>
    make((x, y) => {
      if (!inShirt(x, y)) return [250, 250, 250];
      const f = 1 + amp * Math.sin(x / 2.1 + Math.sin(y / 3.7) * 2) * Math.cos(y / 2.6 + x / 9);
      return [214 * f, 40 * f, 40 * f];
    });
  it('belirgin gölge dalgaları: kırışık', () => {
    const r = analyzeImage(ripple(0.35));
    expect(r.wrinkle).toBe('heavy');
    expect(r.wrinkleConfidence).toBeLessThanOrEqual(0.5);
  });
  it('hafif dalgalanma: pürüzsüz değil', () => {
    const r = analyzeImage(ripple(0.12));
    expect(['light', 'heavy']).toContain(r.wrinkle);
  });
  it('çok şiddetli kırışıklık desen sanılmaz', () => {
    const r = analyzeImage(ripple(0.4));
    expect(r.pattern).toBe('duz');
    expect(r.wrinkle).toBe('heavy');
  });
  it('dalgalanma arttıkça skor artar', () => {
    const a = analyzeImage(ripple(0.05)).wrinkleScore;
    const b = analyzeImage(ripple(0.2)).wrinkleScore;
    const c = analyzeImage(ripple(0.4)).wrinkleScore;
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
  });
  it('yumuşak yatay ışık geçişi kırışıklık sayılmaz', () => {
    const r = analyzeImage(make((x, y) => (inShirt(x, y) ? [214 - y * 0.6, 40, 40] : [250, 250, 250])));
    expect(r.wrinkle).toBe('smooth');
  });
});

describe('zor durumlar', () => {
  it('karmaşık arka planda güven düşer ve uyarı verir', () => {
    const r = analyzeImage(make((x, y) => (inShirt(x, y) ? [214, 40, 40] : [noise(x, y, 255) + 128, noise(y, x, 255) + 128, noise(x + y, y, 255) + 128])));
    expect(r.notes.join(' ')).toMatch(/Arka plan/);
    expect(r.colorConfidence).toBeLessThan(0.7);
  });
  it('çok küçük görüntü kullanılamaz', () => {
    expect(analyzeImage({ width: 8, height: 8, data: new Uint8Array(8 * 8 * 4) }).usable).toBe(false);
  });
});
