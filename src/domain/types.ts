export type Category = 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'bag' | 'accessory';

export type Status = 'clean' | 'dirty' | 'ironed' | 'needs_ironing';

export type Style = 'spor' | 'gunluk' | 'is' | 'sik';

export type Pattern = 'duz' | 'cizgili' | 'kareli' | 'cicekli' | 'desenli';

export type Season = 'ilkbahar' | 'yaz' | 'sonbahar' | 'kis';

export type ColorKey =
  | 'siyah' | 'beyaz' | 'krem' | 'bej' | 'gri' | 'kahve' | 'camel' | 'jean' | 'lacivert'
  | 'kirmizi' | 'bordo' | 'pembe' | 'turuncu' | 'sari' | 'hardal' | 'zeytin' | 'yesil'
  | 'turkuaz' | 'mavi' | 'mor' | 'lila';

export interface Item {
  id: string;
  name: string;
  category: Category;
  color: ColorKey;
  pattern: Pattern;
  style: Style;
  /** 1 (çok ince) – 5 (çok kalın) */
  warmth: number;
  seasons: Season[];
  status: Status;
  photoUri: string | null;
  favorite: boolean;
  wornCount: number;
  wornSinceWash: number;
  lastWornAt: string | null;
  notes: string;
  createdAt: string;
}

export type NewItem = Omit<
  Item,
  'id' | 'wornCount' | 'wornSinceWash' | 'lastWornAt' | 'createdAt' | 'favorite' | 'notes'
> &
  Partial<Pick<Item, 'favorite' | 'notes'>>;

/** Satın alınabilecek hayali parça (eksik analizi için). */
export interface CandidateItem {
  key: string;
  name: string;
  category: Category;
  color: ColorKey;
  pattern: Pattern;
  style: Style;
  warmth: number;
  seasons: Season[];
}

/** Dolaptaki gerçek ya da hayali parçalar için ortak minimum şekil. */
export type Piece = Pick<
  Item,
  'category' | 'color' | 'pattern' | 'style' | 'warmth' | 'seasons'
> & { id: string; name: string };

export interface Outfit {
  /** Elbise ya da [üst, alt] */
  base: Piece[];
  shoes: Piece;
  outerwear: Piece | null;
  bag: Piece | null;
  accessory: Piece | null;
  score: number;
  reasons: string[];
}

export interface WeatherSnapshot {
  /** Hissedilen ortalama sıcaklık, °C */
  tempC: number;
  minC: number;
  maxC: number;
  /** 0–100 */
  rainChance: number;
  windKmh: number;
  /** WMO hava kodu */
  code: number;
  label: string;
  date: string;
}

export const CATEGORY_LABEL: Record<Category, string> = {
  top: 'Üst',
  bottom: 'Alt',
  dress: 'Elbise',
  outerwear: 'Dış giyim',
  shoes: 'Ayakkabı',
  bag: 'Çanta',
  accessory: 'Aksesuar',
};

export const STATUS_LABEL: Record<Status, string> = {
  clean: 'Temiz',
  dirty: 'Kirli',
  ironed: 'Ütülü',
  needs_ironing: 'Ütü bekliyor',
};

export const STYLE_LABEL: Record<Style, string> = {
  spor: 'Spor',
  gunluk: 'Günlük',
  is: 'İş / Smart casual',
  sik: 'Şık / Davet',
};

export const PATTERN_LABEL: Record<Pattern, string> = {
  duz: 'Düz',
  cizgili: 'Çizgili',
  kareli: 'Kareli',
  cicekli: 'Çiçekli',
  desenli: 'Desenli',
};

export const SEASON_LABEL: Record<Season, string> = {
  ilkbahar: 'İlkbahar',
  yaz: 'Yaz',
  sonbahar: 'Sonbahar',
  kis: 'Kış',
};

export const ALL_SEASONS: Season[] = ['ilkbahar', 'yaz', 'sonbahar', 'kis'];
export const ALL_CATEGORIES: Category[] = ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'bag', 'accessory'];
export const ALL_STATUSES: Status[] = ['clean', 'ironed', 'needs_ironing', 'dirty'];
export const ALL_STYLES: Style[] = ['spor', 'gunluk', 'is', 'sik'];
export const ALL_PATTERNS: Pattern[] = ['duz', 'cizgili', 'kareli', 'cicekli', 'desenli'];

/** Giymeye hazır mı? */
export const isReady = (s: Status) => s === 'clean' || s === 'ironed';
