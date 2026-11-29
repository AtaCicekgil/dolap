import type { CandidateItem, Season } from './types';

const ALL: Season[] = ['ilkbahar', 'yaz', 'sonbahar', 'kis'];
const MID: Season[] = ['ilkbahar', 'sonbahar'];
const WARM: Season[] = ['ilkbahar', 'yaz'];
const COLD: Season[] = ['sonbahar', 'kis'];

const c = (
  key: string,
  name: string,
  category: CandidateItem['category'],
  color: CandidateItem['color'],
  style: CandidateItem['style'],
  warmth: number,
  seasons: Season[],
  pattern: CandidateItem['pattern'] = 'duz',
): CandidateItem => ({ key, name, category, color, pattern, style, warmth, seasons });

/**
 * "Bunu alırsan kaç kombin eklenir?" analizinde denenen temel parçalar.
 * Gardırop uzmanlarının sık önerdiği çok yönlü parçalardan oluşur.
 */
export const CANDIDATES: CandidateItem[] = [
  // Ayakkabı
  c('topuklu-siyah', 'Siyah topuklu ayakkabı', 'shoes', 'siyah', 'sik', 2, ALL),
  c('topuklu-bej', 'Bej topuklu ayakkabı', 'shoes', 'bej', 'sik', 2, ALL),
  c('babet-siyah', 'Siyah babet', 'shoes', 'siyah', 'is', 2, MID.concat('yaz')),
  c('loafer-kahve', 'Kahverengi loafer', 'shoes', 'kahve', 'is', 3, MID.concat('kis')),
  c('sneaker-beyaz', 'Beyaz sneaker', 'shoes', 'beyaz', 'gunluk', 2, ['ilkbahar', 'yaz', 'sonbahar']),
  c('sneaker-siyah', 'Siyah spor ayakkabı', 'shoes', 'siyah', 'spor', 2, ALL),
  c('bot-siyah', 'Siyah bot', 'shoes', 'siyah', 'gunluk', 4, COLD),
  c('sandalet-bej', 'Bej sandalet', 'shoes', 'bej', 'gunluk', 1, WARM),
  // Üst
  c('gomlek-beyaz', 'Beyaz gömlek', 'top', 'beyaz', 'is', 2, ['ilkbahar', 'yaz', 'sonbahar']),
  c('gomlek-mavi', 'Açık mavi gömlek', 'top', 'mavi', 'is', 2, MID.concat('yaz')),
  c('tisort-beyaz', 'Beyaz basic tişört', 'top', 'beyaz', 'gunluk', 1, WARM.concat('sonbahar')),
  c('tisort-siyah', 'Siyah basic tişört', 'top', 'siyah', 'gunluk', 1, WARM.concat('sonbahar')),
  c('bluz-krem', 'Krem saten bluz', 'top', 'krem', 'sik', 2, ['ilkbahar', 'yaz', 'sonbahar']),
  c('bluz-siyah', 'Siyah bluz', 'top', 'siyah', 'sik', 2, ALL),
  c('triko-bej', 'Bej triko kazak', 'top', 'bej', 'gunluk', 4, COLD),
  c('triko-gri', 'Gri triko kazak', 'top', 'gri', 'gunluk', 4, COLD),
  c('boyun-siyah', 'Siyah balıkçı yaka', 'top', 'siyah', 'is', 3, COLD.concat('ilkbahar')),
  c('cizgili-tisort', 'Lacivert çizgili tişört', 'top', 'lacivert', 'gunluk', 2, WARM.concat('sonbahar'), 'cizgili'),
  // Alt
  c('jean-mavi', 'Mavi mom jean', 'bottom', 'jean', 'gunluk', 3, ALL),
  c('jean-siyah', 'Siyah jean', 'bottom', 'siyah', 'gunluk', 3, ALL),
  c('pantolon-siyah', 'Siyah kumaş pantolon', 'bottom', 'siyah', 'is', 3, ALL),
  c('pantolon-bej', 'Bej kumaş pantolon', 'bottom', 'bej', 'is', 3, ['ilkbahar', 'yaz', 'sonbahar']),
  c('etek-midi', 'Siyah midi etek', 'bottom', 'siyah', 'sik', 2, ['ilkbahar', 'sonbahar', 'kis']),
  c('etek-plise', 'Bej plise etek', 'bottom', 'bej', 'is', 2, ['ilkbahar', 'yaz', 'sonbahar']),
  c('tayt-spor', 'Siyah spor tayt', 'bottom', 'siyah', 'spor', 2, ALL),
  c('sort-jean', 'Kot şort', 'bottom', 'jean', 'gunluk', 1, WARM),
  // Elbise
  c('elbise-siyah', 'Siyah küçük elbise', 'dress', 'siyah', 'sik', 2, ALL),
  c('elbise-cicekli', 'Çiçekli midi elbise', 'dress', 'pembe', 'gunluk', 1, WARM, 'cicekli'),
  c('elbise-gomlek', 'Lacivert gömlek elbise', 'dress', 'lacivert', 'is', 2, ['ilkbahar', 'yaz', 'sonbahar']),
  // Dış giyim
  c('trenc-bej', 'Bej trençkot', 'outerwear', 'bej', 'is', 2, MID),
  c('blazer-siyah', 'Siyah blazer ceket', 'outerwear', 'siyah', 'is', 2, ['ilkbahar', 'sonbahar', 'yaz']),
  c('palto-camel', 'Camel palto', 'outerwear', 'camel', 'is', 5, COLD),
  c('mont-siyah', 'Siyah mont', 'outerwear', 'siyah', 'gunluk', 5, ['sonbahar', 'kis']),
  c('kot-ceket', 'Kot ceket', 'outerwear', 'jean', 'gunluk', 2, MID.concat('yaz')),
  // Çanta / aksesuar
  c('canta-siyah', 'Siyah el çantası', 'bag', 'siyah', 'is', 2, ALL),
  c('canta-bej', 'Bej omuz çantası', 'bag', 'bej', 'gunluk', 2, ALL),
  c('esarp-krem', 'Krem ipek eşarp', 'accessory', 'krem', 'is', 1, ALL),
];
