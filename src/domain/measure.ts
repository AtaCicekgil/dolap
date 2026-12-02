import { segment, type RgbaImage } from './vision';

/**
 * Fotoğraftan YALNIZCA ölçü çıkarır: silüetin satır satır genişlik profili.
 * Hiçbir piksel/renk/görüntü saklanmaz; çıktı birkaç yüz karakterlik bir sayı listesidir.
 * Yeni kıyafet nesnesi bu ölçülerden sıfırdan çizilir (src/ui/GarmentArt.tsx).
 */
export interface SilhouetteRow {
  /** 0 (üst) – 1 (alt), parçanın sınırlayıcı kutusuna göre */
  y: number;
  /** Sol/sağ kenar, 0–1 */
  l: number;
  r: number;
  /** Satırın [l, r] aralığının ne kadarı doludur (1 = tam dolu; bacak arası gibi boşluklar < 1) */
  fill: number;
}

export interface Silhouette {
  /** Sınırlayıcı kutunun genişlik / yükseklik oranı */
  aspect: number;
  rows: SilhouetteRow[];
}

export const SILHOUETTE_ROWS = 32;

/** En büyük bağlı bileşeni tutar (dağınık lekeleri/gölge adacıklarını atar). */
function largestComponent(mask: Uint8Array, w: number, h: number): { mask: Uint8Array; area: number } {
  const label = new Int32Array(w * h);
  let best = 0;
  let bestId = 0;
  let id = 0;
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || label[i]) continue;
    id++;
    let size = 0;
    label[i] = id;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop()!;
      size++;
      const x = j % w;
      const y = (j - x) / w;
      if (x > 0 && mask[j - 1] && !label[j - 1]) { label[j - 1] = id; stack.push(j - 1); }
      if (x < w - 1 && mask[j + 1] && !label[j + 1]) { label[j + 1] = id; stack.push(j + 1); }
      if (y > 0 && mask[j - w] && !label[j - w]) { label[j - w] = id; stack.push(j - w); }
      if (y < h - 1 && mask[j + w] && !label[j + w]) { label[j + w] = id; stack.push(j + w); }
    }
    if (size > best) { best = size; bestId = id; }
  }
  const out = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (label[i] === bestId) out[i] = 1;
  return { mask: out, area: best };
}

/**
 * Silüet ölçüsü. Parça arka plandan ayrılamıyorsa (karmaşık zemin, kadrajı dolduruyor) null döner;
 * çağıran taraf varsayılan şekle düşer.
 */
export function measureSilhouette(img: RgbaImage): Silhouette | null {
  const { width: w, height: h } = img;
  const seg = segment(img, []);
  if (seg.usedFallback || seg.fgFraction > 0.92 || seg.confFactor < 0.8) return null;

  const { mask, area } = largestComponent(seg.region, w, h);
  if (area < w * h * 0.04) return null;

  let minX = w, maxX = -1, minY = h, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  if (bw < 12 || bh < 12) return null;

  const rows: SilhouetteRow[] = [];
  for (let i = 0; i < SILHOUETTE_ROWS; i++) {
    const y = (i + 0.5) / SILHOUETTE_ROWS;
    const py = Math.min(maxY, minY + Math.floor(y * bh));
    let l = -1, r = -1, count = 0;
    for (let x = minX; x <= maxX; x++) {
      if (mask[py * w + x]) {
        if (l < 0) l = x;
        r = x;
        count++;
      }
    }
    if (l < 0) {
      const prev = rows[rows.length - 1];
      rows.push({ y, l: prev?.l ?? 0.5, r: prev?.r ?? 0.5, fill: 1 });
      continue;
    }
    rows.push({
      y,
      l: (l - minX) / bw,
      r: (r - minX + 1) / bw,
      fill: count / (r - l + 1),
    });
  }

  // [1,2,1] yumuşatma
  const sm = (f: (r: SilhouetteRow) => number, i: number) => {
    const a = f(rows[Math.max(0, i - 1)]), b = f(rows[i]), c = f(rows[Math.min(rows.length - 1, i + 1)]);
    return (a + 2 * b + c) / 4;
  };
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const smoothed = rows.map((row, i) => ({
    y: r3(row.y),
    l: r3(sm((q) => q.l, i)),
    r: r3(sm((q) => q.r, i)),
    fill: r3(sm((q) => q.fill, i)),
  }));
  return { aspect: r3(bw / bh), rows: smoothed };
}
