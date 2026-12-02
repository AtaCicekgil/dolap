import { COLORS, colorHarmony } from './colors';
import {
  isReady,
  type Item,
  type Outfit,
  type Piece,
  type Style,
  type WeatherSnapshot,
} from './types';

/** Resmiyet seviyesi: iki parça arasında 2+ fark varsa birlikte giyilmez (ör. spor + davet). */
export const STYLE_LEVEL: Record<Style, number> = { spor: 1, gunluk: 2, is: 3, sik: 4 };

/** Bir kombinin "geçerli" sayılması için asgari puan. */
export const MIN_SCORE = 65;

export interface OutfitContext {
  weather?: WeatherSnapshot | null;
  /** Belirli bir ortam için süz (ör. iş). */
  style?: Style | null;
}

// ---------------------------------------------------------------------------
// Çift uyumu
// ---------------------------------------------------------------------------

/** İki parçanın uyumu (0–100). Bir arada giyilemiyorsa -1. */
export function pairScore(a: Piece, b: Piece): number {
  if (Math.abs(STYLE_LEVEL[a.style] - STYLE_LEVEL[b.style]) >= 2) return -1;
  let s = colorHarmony(a.color, b.color).score;
  if (a.pattern !== 'duz' && b.pattern !== 'duz') s -= a.pattern === b.pattern ? 15 : 28;
  if (STYLE_LEVEL[a.style] !== STYLE_LEVEL[b.style]) s -= 4;
  return Math.max(0, s);
}

const sharesSeason = (pieces: Piece[]) =>
  pieces[0].seasons.some((s) => pieces.every((p) => p.seasons.includes(s)));

/** Kalıp ve boy dengesi: bol+bol ve uzun+uzun orantıyı bozar; bol+dar denge kurar. */
export function shapeAdjust(base: Piece[]): number {
  if (base.length !== 2) return 0;
  const [top, bottom] = base;
  let d = 0;
  if (top.fit === 'bol' && bottom.fit === 'bol') d -= 12;
  else if ((top.fit === 'bol' && bottom.fit === 'dar') || (top.fit === 'dar' && bottom.fit === 'bol')) d += 3;
  if (top.garmentLength === 'uzun' && bottom.garmentLength === 'uzun') d -= 8;
  return d;
}

/** Dış giyim, çanta ve aksesuar mevsim ortaklığını bozmasın diye sadece çekirdek parçalar için. */
function coreScore(base: Piece[], shoes: Piece): number {
  const parts = [...base, shoes];
  if (!sharesSeason(parts)) return -1;
  let total = 0;
  let n = 0;
  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) {
      const p = pairScore(parts[i], parts[j]);
      if (p < 0) return -1;
      total += p;
      n++;
    }
  }
  let s = total / n + shapeAdjust(base);
  const loud = new Set(parts.filter((p) => !COLORS[p.color].neutral).map((p) => p.color));
  if (loud.size > 2) s -= 22;
  const patterned = parts.filter((p) => p.pattern !== 'duz').length;
  if (patterned > 1) s -= 10;
  return Math.max(0, Math.round(s));
}

// ---------------------------------------------------------------------------
// Sayım (eksik analizi için hızlı yol)
// ---------------------------------------------------------------------------

function buildBases(pieces: Piece[]): Piece[][] {
  const tops = pieces.filter((p) => p.category === 'top');
  const bottoms = pieces.filter((p) => p.category === 'bottom');
  const dresses = pieces.filter((p) => p.category === 'dress');
  const bases: Piece[][] = dresses.map((d) => [d]);
  for (const t of tops) {
    for (const b of bottoms) {
      if (pairScore(t, b) >= 0) bases.push([t, b]);
    }
  }
  return bases;
}

/** Elbise/üst+alt ile ayakkabı eşleşmesinden oluşan geçerli çekirdek kombin sayısı. */
export function countOutfits(pieces: Piece[], style?: Style | null): number {
  const shoes = pieces.filter((p) => p.category === 'shoes');
  let count = 0;
  for (const base of buildBases(pieces)) {
    if (style && !matchesStyle(base, style)) continue;
    for (const sh of shoes) {
      if (style && !matchesStyle([sh], style)) continue;
      if (coreScore(base, sh) >= MIN_SCORE) count++;
    }
  }
  return count;
}

function matchesStyle(parts: Piece[], style: Style) {
  const target = STYLE_LEVEL[style];
  return parts.every((p) => Math.abs(STYLE_LEVEL[p.style] - target) <= 1);
}

// ---------------------------------------------------------------------------
// Hava durumu
// ---------------------------------------------------------------------------

/** Verilen sıcaklık için ideal toplam kalınlık (1–5). */
export function targetWarmth(tempC: number): number {
  if (tempC >= 28) return 1;
  if (tempC >= 22) return 1.7;
  if (tempC >= 16) return 2.5;
  if (tempC >= 10) return 3.6;
  if (tempC >= 4) return 4.5;
  return 5.2;
}

export function needsOuterwear(w?: WeatherSnapshot | null): boolean {
  if (!w) return false;
  return w.tempC < 16 || w.rainChance >= 50 || (w.windKmh > 35 && w.tempC < 22);
}

/** Dış giyim ve ayakkabıyla birlikte tüm kombinin kalınlığı. */
function outfitWarmth(base: Piece[], shoes: Piece, outerwear: Piece | null): number {
  const body = base.reduce((a, p) => a + p.warmth, 0) / base.length;
  let w = body;
  if (outerwear) w += outerwear.warmth * 0.3;
  w += (shoes.warmth - 2) * 0.15;
  return w;
}

function weatherAdjust(
  base: Piece[],
  shoes: Piece,
  outerwear: Piece | null,
  w: WeatherSnapshot,
  reasons: string[],
): number {
  let delta = 0;
  const target = targetWarmth(w.tempC);
  const have = outfitWarmth(base, shoes, outerwear);
  const gap = have - target;
  delta -= Math.min(30, Math.abs(gap) * 11);
  if (Math.abs(gap) <= 0.7) reasons.push(`${Math.round(w.tempC)}°C için uygun kalınlık`);
  else if (gap < 0) reasons.push('Hava için biraz ince kalabilir');
  else reasons.push('Hava için biraz kalın kalabilir');

  if (needsOuterwear(w) && !outerwear) {
    delta -= 12;
    reasons.push('Dışarısı için bir dış giyim eksik');
  }
  if (w.rainChance >= 50 && shoes.warmth <= 1) {
    delta -= 15;
    reasons.push('Yağmurda açık ayakkabı uygun değil');
  }
  if (w.tempC < 10 && shoes.warmth <= 2) delta -= 10;

  const fabrics = [...base, shoes, outerwear].filter(Boolean).map((p) => p!.fabric);
  if (w.tempC < 12 && fabrics.includes('keten')) {
    delta -= 8;
    reasons.push('Keten bu havada yetersiz kalabilir');
  }
  if (w.tempC > 26 && (fabrics.includes('yun') || fabrics.includes('triko'))) {
    delta -= 15;
    reasons.push('Yün/triko bu sıcakta bunaltabilir');
  }
  return delta;
}

// ---------------------------------------------------------------------------
// Kombin üretimi
// ---------------------------------------------------------------------------

function bestExtra(
  candidates: Piece[],
  anchor: Piece[],
  chooser?: (p: Piece) => number,
): Piece | null {
  let best: Piece | null = null;
  let bestScore = -Infinity;
  for (const c of candidates) {
    let total = 0;
    let ok = true;
    for (const a of anchor) {
      const p = pairScore(c, a);
      if (p < 0) { ok = false; break; }
      total += p;
    }
    if (!ok) continue;
    const s = total / anchor.length + (chooser ? chooser(c) : 0);
    if (s > bestScore) { bestScore = s; best = c; }
  }
  return best && bestScore >= 55 ? best : null;
}

function daysSince(iso: string | null): number {
  if (!iso) return 60;
  return Math.max(0, (Date.now() - new Date(iso).getTime()) / 86_400_000);
}

export interface RankedOutfit extends Outfit {
  items: Item[];
}

/**
 * Hazır (temiz/ütülü) parçalardan en iyi kombinleri üretir.
 * Aynı üst veya alt parçanın liste içinde 2'den fazla geçmesine izin vermez.
 */
export function generateOutfits(items: Item[], ctx: OutfitContext = {}, limit = 10): RankedOutfit[] {
  const ready = items.filter((i) => isReady(i.status));
  const byId = new Map(ready.map((i) => [i.id, i]));
  const shoes = ready.filter((i) => i.category === 'shoes');
  const outers = ready.filter((i) => i.category === 'outerwear');
  const bags = ready.filter((i) => i.category === 'bag');
  const accs = ready.filter((i) => i.category === 'accessory');

  const scored: RankedOutfit[] = [];
  for (const base of buildBases(ready)) {
    if (ctx.style && !matchesStyle(base, ctx.style)) continue;
    for (const sh of shoes) {
      if (ctx.style && !matchesStyle([sh], ctx.style)) continue;
      const core = coreScore(base, sh);
      if (core < MIN_SCORE) continue;

      const reasons: string[] = [];
      const harmony = colorHarmony(base[0].color, sh.color).kind;
      reasons.push(`${COLORS[base[0].color].label} ve ${COLORS[sh.color].label}: ${harmony} uyumu`);

      const w = ctx.weather ?? null;
      let outerwear: Piece | null = null;
      if (outers.length) {
        const wantOuter = !w || needsOuterwear(w);
        if (wantOuter) {
          const need = w ? targetWarmth(w.tempC) : 3;
          outerwear = bestExtra(outers, [...base, sh], (o) => {
            const have = outfitWarmth(base, sh, o);
            return -Math.abs(have - need) * 6;
          });
        }
      }
      const bag = bestExtra(bags, [...base, sh]);
      const accessory = bestExtra(accs, base);

      let score = core;
      if (w) score += weatherAdjust(base, sh, outerwear, w, reasons);
      // Uzun süredir giyilmeyenlere hafif öncelik.
      const rest = [...base, sh].reduce((a, p) => a + Math.min(30, daysSince(byId.get(p.id)?.lastWornAt ?? null)), 0);
      score += Math.min(4, rest / 40);
      const fav = [...base, sh].filter((p) => byId.get(p.id)?.favorite).length;
      score += fav;

      score = Math.max(0, Math.min(100, Math.round(score)));
      const parts = [...base, sh, outerwear, bag, accessory].filter(Boolean) as Piece[];
      scored.push({
        base,
        shoes: sh,
        outerwear,
        bag,
        accessory,
        score,
        reasons,
        items: parts.map((p) => byId.get(p.id)!).filter(Boolean),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Çeşitlilik: aynı parça en fazla 2 kez.
  const used = new Map<string, number>();
  const out: RankedOutfit[] = [];
  for (const o of scored) {
    const keys = [...o.base.map((b) => b.id)];
    if (keys.some((k) => (used.get(k) ?? 0) >= 2)) continue;
    keys.forEach((k) => used.set(k, (used.get(k) ?? 0) + 1));
    out.push(o);
    if (out.length >= limit) break;
  }
  return out;
}

/** Dolaptaki tüm parçalarla (kirli olanlar dahil) oluşturulabilecek toplam kombin sayısı. */
export function totalOutfitCount(items: Item[], style?: Style | null): number {
  return countOutfits(items, style);
}
