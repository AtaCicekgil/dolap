import { randomUUID } from 'expo-crypto';
import type { Item, NewItem, Season, Status } from '@/domain/types';
import { getDb } from './database';

// ---------------------------------------------------------------------------
// Değişiklik bildirimi: ekranlar veriyi yeniden yükleyebilsin
// ---------------------------------------------------------------------------
type Listener = () => void;
const listeners = new Set<Listener>();
export const subscribe = (l: Listener) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const notify = () => listeners.forEach((l) => l());

// ---------------------------------------------------------------------------
// Satır <-> model dönüşümü
// ---------------------------------------------------------------------------
interface ItemRow {
  id: string;
  name: string;
  category: Item['category'];
  color: Item['color'];
  pattern: Item['pattern'];
  style: Item['style'];
  warmth: number;
  seasons: string;
  fit: Item['fit'];
  garment_length: Item['garmentLength'];
  sleeve: Item['sleeve'];
  fabric: Item['fabric'];
  art: string | null;
  status: Status;
  photo_uri: string | null;
  favorite: number;
  worn_count: number;
  worn_since_wash: number;
  last_worn_at: string | null;
  notes: string;
  created_at: string;
}

const parseSeasons = (s: string): Season[] => {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? (v as Season[]) : [];
  } catch {
    return [];
  }
};

const parseArt = (s: string | null): Item['art'] => {
  if (!s) return null;
  try {
    return JSON.parse(s) as Item['art'];
  } catch {
    return null;
  }
};

const toItem = (r: ItemRow): Item => ({
  id: r.id,
  name: r.name,
  category: r.category,
  color: r.color,
  pattern: r.pattern,
  style: r.style,
  warmth: r.warmth,
  seasons: parseSeasons(r.seasons),
  fit: r.fit ?? null,
  garmentLength: r.garment_length ?? null,
  sleeve: r.sleeve ?? null,
  fabric: r.fabric ?? null,
  art: parseArt(r.art),
  status: r.status,
  photoUri: r.photo_uri,
  favorite: r.favorite === 1,
  wornCount: r.worn_count,
  wornSinceWash: r.worn_since_wash,
  lastWornAt: r.last_worn_at,
  notes: r.notes,
  createdAt: r.created_at,
});

const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------------------
// Parçalar
// ---------------------------------------------------------------------------
export async function listItems(): Promise<Item[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ItemRow>('SELECT * FROM items ORDER BY created_at DESC');
  return rows.map(toItem);
}

export async function getItem(id: string): Promise<Item | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<ItemRow>('SELECT * FROM items WHERE id = ?', id);
  return r ? toItem(r) : null;
}

export async function insertItem(input: NewItem, id: string = randomUUID()): Promise<Item> {
  const db = await getDb();
  const ts = nowIso();
  await db.runAsync(
    `INSERT INTO items (id, name, category, color, pattern, style, warmth, seasons, fit, garment_length, sleeve, fabric,
       art, status, photo_uri, favorite, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.name.trim(),
    input.category,
    input.color,
    input.pattern,
    input.style,
    input.warmth,
    JSON.stringify(input.seasons),
    input.fit ?? null,
    input.garmentLength ?? null,
    input.sleeve ?? null,
    input.fabric ?? null,
    input.art ? JSON.stringify(input.art) : null,
    input.status,
    input.photoUri,
    input.favorite ? 1 : 0,
    input.notes ?? '',
    ts,
    ts,
  );
  notify();
  return (await getItem(id))!;
}

export async function updateItem(id: string, input: NewItem): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE items SET name = ?, category = ?, color = ?, pattern = ?, style = ?, warmth = ?, seasons = ?,
       fit = ?, garment_length = ?, sleeve = ?, fabric = ?, art = ?,
       status = ?, photo_uri = ?, favorite = ?, notes = ?, updated_at = ? WHERE id = ?`,
    input.name.trim(),
    input.category,
    input.color,
    input.pattern,
    input.style,
    input.warmth,
    JSON.stringify(input.seasons),
    input.fit ?? null,
    input.garmentLength ?? null,
    input.sleeve ?? null,
    input.fabric ?? null,
    input.art ? JSON.stringify(input.art) : null,
    input.status,
    input.photoUri,
    input.favorite ? 1 : 0,
    input.notes ?? '',
    nowIso(),
    id,
  );
  notify();
}

export async function deleteItem(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM items WHERE id = ?', id);
  notify();
}

export async function setStatus(ids: string[], status: Status): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const id of ids) {
      // Yıkandığında giyim sayacı sıfırlanır.
      if (status === 'clean' || status === 'needs_ironing') {
        await db.runAsync(
          'UPDATE items SET status = ?, worn_since_wash = 0, updated_at = ? WHERE id = ?',
          status, nowIso(), id,
        );
      } else {
        await db.runAsync('UPDATE items SET status = ?, updated_at = ? WHERE id = ?', status, nowIso(), id);
      }
    }
  });
  notify();
}

export async function toggleFavorite(id: string, value: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE items SET favorite = ?, updated_at = ? WHERE id = ?', value ? 1 : 0, nowIso(), id);
  notify();
}

/** Kaç giyişten sonra kirli sayılır. */
export const WASH_AFTER: Record<Item['category'], number> = {
  top: 1,
  dress: 1,
  bottom: 3,
  outerwear: 8,
  shoes: 0, // 0 = hiçbir zaman otomatik kirli olmaz
  bag: 0,
  accessory: 0,
};

/** Kombini giydim: sayaçları artır, eşiği geçen parçaları kirli işaretle. */
export async function markWorn(itemIds: string[]): Promise<{ madeDirty: string[] }> {
  const db = await getDb();
  const madeDirty: string[] = [];
  const ts = nowIso();
  await db.withTransactionAsync(async () => {
    for (const id of itemIds) {
      const r = await db.getFirstAsync<ItemRow>('SELECT * FROM items WHERE id = ?', id);
      if (!r) continue;
      const since = r.worn_since_wash + 1;
      const limit = WASH_AFTER[r.category];
      const dirty = limit > 0 && since >= limit;
      await db.runAsync(
        `UPDATE items SET worn_count = worn_count + 1, worn_since_wash = ?, last_worn_at = ?,
           status = ?, updated_at = ? WHERE id = ?`,
        since, ts, dirty ? 'dirty' : r.status, ts, id,
      );
      if (dirty) madeDirty.push(id);
    }
    await db.runAsync(
      'INSERT INTO wear_log (id, worn_on, item_ids) VALUES (?, ?, ?)',
      randomUUID(), ts.slice(0, 10), JSON.stringify(itemIds),
    );
  });
  notify();
  return { madeDirty };
}

// ---------------------------------------------------------------------------
// Kayıtlı kombinler
// ---------------------------------------------------------------------------
export interface SavedOutfit {
  id: string;
  name: string;
  itemIds: string[];
  createdAt: string;
}

export async function listSavedOutfits(): Promise<SavedOutfit[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; name: string; item_ids: string; created_at: string }>(
    'SELECT * FROM saved_outfits ORDER BY created_at DESC',
  );
  return rows.map((r) => ({ id: r.id, name: r.name, itemIds: JSON.parse(r.item_ids) as string[], createdAt: r.created_at }));
}

export async function saveOutfit(name: string, itemIds: string[]): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO saved_outfits (id, name, item_ids, created_at) VALUES (?, ?, ?, ?)',
    randomUUID(), name.trim() || 'Kombinim', JSON.stringify(itemIds), nowIso(),
  );
  notify();
}

export async function deleteSavedOutfit(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM saved_outfits WHERE id = ?', id);
  notify();
}

// ---------------------------------------------------------------------------
// Ayarlar
// ---------------------------------------------------------------------------
export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return r?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key, value,
  );
  notify();
}
