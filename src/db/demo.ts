import type { NewItem } from '@/domain/types';
import { insertItem } from './repo';

const ALL = ['ilkbahar', 'yaz', 'sonbahar', 'kis'] as const;
const mk = (p: Partial<NewItem> & Pick<NewItem, 'name' | 'category' | 'color'>): NewItem => ({
  pattern: 'duz',
  style: 'gunluk',
  warmth: 2,
  seasons: [...ALL],
  status: 'clean',
  photoUri: null,
  ...p,
});

/** Uygulamayı denemek için küçük bir örnek dolap yükler. */
export async function loadDemoWardrobe() {
  const items: NewItem[] = [
    mk({ name: 'Beyaz gömlek', category: 'top', color: 'beyaz', style: 'is', status: 'ironed', seasons: ['ilkbahar', 'yaz', 'sonbahar'] }),
    mk({ name: 'Bej triko kazak', category: 'top', color: 'bej', warmth: 4, seasons: ['sonbahar', 'kis'] }),
    mk({ name: 'Çizgili tişört', category: 'top', color: 'lacivert', pattern: 'cizgili', warmth: 1, seasons: ['ilkbahar', 'yaz', 'sonbahar'] }),
    mk({ name: 'Siyah bluz', category: 'top', color: 'siyah', style: 'sik', status: 'dirty' }),
    mk({ name: 'Mavi mom jean', category: 'bottom', color: 'jean', warmth: 3 }),
    mk({ name: 'Siyah kumaş pantolon', category: 'bottom', color: 'siyah', style: 'is', warmth: 3, status: 'needs_ironing' }),
    mk({ name: 'Camel midi etek', category: 'bottom', color: 'camel', style: 'is', warmth: 2 }),
    mk({ name: 'Çiçekli yazlık elbise', category: 'dress', color: 'pembe', pattern: 'cicekli', warmth: 1, seasons: ['ilkbahar', 'yaz'] }),
    mk({ name: 'Beyaz sneaker', category: 'shoes', color: 'beyaz', warmth: 2, seasons: ['ilkbahar', 'yaz', 'sonbahar'] }),
    mk({ name: 'Kahverengi bot', category: 'shoes', color: 'kahve', warmth: 4, seasons: ['sonbahar', 'kis'] }),
    mk({ name: 'Camel palto', category: 'outerwear', color: 'camel', style: 'is', warmth: 5, seasons: ['sonbahar', 'kis'] }),
    mk({ name: 'Kot ceket', category: 'outerwear', color: 'jean', warmth: 2, seasons: ['ilkbahar', 'yaz', 'sonbahar'] }),
    mk({ name: 'Siyah el çantası', category: 'bag', color: 'siyah', style: 'is' }),
  ];
  for (const it of items) await insertItem(it);
}
