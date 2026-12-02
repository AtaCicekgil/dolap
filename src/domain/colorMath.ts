/** Hex renk karıştırma: ışık/gölge ve kontrast renkleri üretmek için. */
const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

export function parseHex(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
export const toHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('');

/** amount > 0 → beyaza, < 0 → siyaha doğru karıştır (−1…1). */
export function shade(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  const t = amount >= 0 ? 255 : 0;
  const a = Math.abs(amount);
  return toHex(r + (t - r) * a, g + (t - g) * a, b + (t - b) * a);
}

export const luminance = (hex: string) => {
  const [r, g, b] = parseHex(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

/** Desen ikinci rengi yoksa ana renkten okunaklı bir karşıt ton türetir. */
export const contrastOf = (hex: string) => (luminance(hex) > 0.5 ? shade(hex, -0.45) : shade(hex, 0.55));

/** Tohumdan deterministik 0–1 rastgele sayı üretici (aynı parça her seferinde aynı görünür). */
export function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
