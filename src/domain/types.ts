export type Category = 'top' | 'bottom' | 'dress' | 'outerwear' | 'shoes' | 'bag' | 'accessory';

export type Status = 'clean' | 'dirty' | 'ironed' | 'needs_ironing';

export type Style = 'spor' | 'gunluk' | 'is' | 'sik';

export type Pattern = 'duz' | 'cizgili' | 'kareli' | 'cicekli' | 'desenli';

export type Fit = 'dar' | 'normal' | 'bol';
export type GarmentLength = 'kisa' | 'orta' | 'uzun';
export type Sleeve = 'kolsuz' | 'kisa' | 'uzun';
export type Fabric = 'pamuk' | 'keten' | 'yun' | 'triko' | 'denim' | 'deri' | 'saten' | 'sentetik';

/** Fotoğraftan çıkarılan ölçüler (piksel değil, sayı). Yeni kıyafet nesnesi bunlardan çizilir. */
export interface ArtSpec {
  silhouette?: import('./measure').Silhouette | null;
  secondary?: ColorKey | null;
  stripe?: { orientation: 'h' | 'v' | 'both'; period: number } | null;
}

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
  /** Ayrıntılı kıyafet kartı (isteğe bağlı) */
  fit: Fit | null;
  garmentLength: GarmentLength | null;
  sleeve: Sleeve | null;
  fabric: Fabric | null;
  /** Fotoğraftan çıkarılan ölçüler; yoksa varsayılan şekil çizilir */
  art: ArtSpec | null;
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
  'id' | 'wornCount' | 'wornSinceWash' | 'lastWornAt' | 'createdAt' | 'favorite' | 'notes' | 'fit' | 'garmentLength' | 'sleeve' | 'fabric' | 'art'
> &
  Partial<Pick<Item, 'favorite' | 'notes' | 'fit' | 'garmentLength' | 'sleeve' | 'fabric' | 'art'>>;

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
> &
  Partial<Pick<Item, 'fit' | 'garmentLength' | 'sleeve' | 'fabric'>> & { id: string; name: string };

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

export const FIT_LABEL: Record<Fit, string> = { dar: 'Dar', normal: 'Normal', bol: 'Bol / oversize' };
export const LENGTH_LABEL: Record<GarmentLength, string> = { kisa: 'Kısa', orta: 'Orta', uzun: 'Uzun' };
export const SLEEVE_LABEL: Record<Sleeve, string> = { kolsuz: 'Kolsuz', kisa: 'Kısa kollu', uzun: 'Uzun kollu' };
export const FABRIC_LABEL: Record<Fabric, string> = {
  pamuk: 'Pamuk', keten: 'Keten', yun: 'Yün', triko: 'Triko', denim: 'Denim', deri: 'Deri', saten: 'Saten', sentetik: 'Sentetik',
};
export const ALL_FITS: Fit[] = ['dar', 'normal', 'bol'];
export const ALL_LENGTHS: GarmentLength[] = ['kisa', 'orta', 'uzun'];
export const ALL_SLEEVES: Sleeve[] = ['kolsuz', 'kisa', 'uzun'];
export const ALL_FABRICS: Fabric[] = ['pamuk', 'keten', 'yun', 'triko', 'denim', 'deri', 'saten', 'sentetik'];

export const ALL_SEASONS: Season[] = ['ilkbahar', 'yaz', 'sonbahar', 'kis'];
export const ALL_CATEGORIES: Category[] = ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'bag', 'accessory'];
export const ALL_STATUSES: Status[] = ['clean', 'ironed', 'needs_ironing', 'dirty'];
export const ALL_STYLES: Style[] = ['spor', 'gunluk', 'is', 'sik'];
export const ALL_PATTERNS: Pattern[] = ['duz', 'cizgili', 'kareli', 'cicekli', 'desenli'];

/** Giymeye hazır mı? */
export const isReady = (s: Status) => s === 'clean' || s === 'ironed';
