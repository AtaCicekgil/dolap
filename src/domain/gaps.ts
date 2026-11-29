import { CANDIDATES } from './catalog';
import { countOutfits } from './outfits';
import type { CandidateItem, Category, Item, Piece } from './types';

export interface GapSuggestion {
  candidate: CandidateItem;
  /** Bu parça eklenirse oluşacak ek kombin sayısı. */
  extraOutfits: number;
  /** Toplam kombin sayısı bu parçayla. */
  totalAfter: number;
}

export interface WardrobeInsight {
  kind: 'missing-category' | 'imbalance' | 'info';
  text: string;
}

const toPiece = (i: Item | CandidateItem): Piece => ({
  id: 'key' in i ? `cand:${i.key}` : i.id,
  name: i.name,
  category: i.category,
  color: i.color,
  pattern: i.pattern,
  style: i.style,
  warmth: i.warmth,
  seasons: i.seasons,
});

/** Aynı kategori+renk+tarz+desen zaten dolapta varsa tekrar önerme. */
const alreadyOwned = (items: Item[], c: CandidateItem) =>
  items.some(
    (i) => i.category === c.category && i.color === c.color && i.style === c.style && i.pattern === c.pattern,
  );

/**
 * Dolaba eklenince en çok yeni kombin açan parçaları bulur.
 * Her aday için "dolap + aday" ile "dolap" arasındaki kombin farkı hesaplanır.
 */
export function suggestPurchases(items: Item[], limit = 8): GapSuggestion[] {
  const base = items.map(toPiece);
  const before = countOutfits(base);
  const out: GapSuggestion[] = [];
  for (const cand of CANDIDATES) {
    if (alreadyOwned(items, cand)) continue;
    const after = countOutfits([...base, toPiece(cand)]);
    const extra = after - before;
    if (extra > 0) out.push({ candidate: cand, extraOutfits: extra, totalAfter: after });
  }
  out.sort((a, b) => b.extraOutfits - a.extraOutfits);
  return out.slice(0, limit);
}

export function wardrobeInsights(items: Item[]): WardrobeInsight[] {
  const out: WardrobeInsight[] = [];
  const n = (c: Category) => items.filter((i) => i.category === c).length;
  if (items.length === 0) return out;

  if (n('shoes') === 0) out.push({ kind: 'missing-category', text: 'Hiç ayakkabın yok; kombinler ayakkabıyla tamamlanır.' });
  if (n('top') + n('dress') === 0) out.push({ kind: 'missing-category', text: 'Üst veya elbise ekle; kombin kurmak için gerekli.' });
  if (n('bottom') + n('dress') === 0) out.push({ kind: 'missing-category', text: 'Alt giyim (pantolon, etek…) ekle.' });
  if (n('outerwear') === 0) out.push({ kind: 'missing-category', text: 'Dış giyim yok; serin ve yağmurlu günlerde kombinlerin eksik kalır.' });
  if (n('bag') === 0) out.push({ kind: 'info', text: 'Çanta eklersen kombinlere tamamlayıcı öneri de gelir.' });

  const dirty = items.filter((i) => i.status === 'dirty').length;
  if (dirty / items.length > 0.4) out.push({ kind: 'info', text: `Parçaların %${Math.round((dirty / items.length) * 100)}'i kirli; çamaşır zamanı olabilir.` });

  const tops = n('top');
  const bottoms = n('bottom');
  if (tops >= 3 && bottoms > 0 && tops / bottoms >= 4) {
    out.push({ kind: 'imbalance', text: 'Üst sayın alta göre çok fazla; birkaç çok yönlü alt kombin sayını katlar.' });
  }
  if (bottoms >= 3 && tops > 0 && bottoms / tops >= 4) {
    out.push({ kind: 'imbalance', text: 'Alt sayın üste göre çok fazla; birkaç çok yönlü üst eklemek işe yarar.' });
  }
  return out;
}

export { toPiece };
