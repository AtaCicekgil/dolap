import * as SQLite from 'expo-sqlite';

/**
 * Yerel SQLite veritabanı. Şema, supabase/migrations/0001_init.sql ile birebir aynı alanları taşır;
 * böylece daha sonra sunucuya taşımak kolaydır.
 */
const DB_NAME = 'dolap.db';
const SCHEMA_VERSION = 3;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await migrate(db);
      return db;
    })();
  }
  return dbPromise;
}

async function migrate(db: SQLite.SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= SCHEMA_VERSION) return;

  await db.withTransactionAsync(async () => {
    if (current < 1) {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS items (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          color TEXT NOT NULL,
          pattern TEXT NOT NULL DEFAULT 'duz',
          style TEXT NOT NULL DEFAULT 'gunluk',
          warmth INTEGER NOT NULL DEFAULT 2,
          seasons TEXT NOT NULL DEFAULT '[]',
          status TEXT NOT NULL DEFAULT 'clean',
          photo_uri TEXT,
          favorite INTEGER NOT NULL DEFAULT 0,
          worn_count INTEGER NOT NULL DEFAULT 0,
          worn_since_wash INTEGER NOT NULL DEFAULT 0,
          last_worn_at TEXT,
          notes TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS items_category_idx ON items(category);
        CREATE INDEX IF NOT EXISTS items_status_idx ON items(status);

        CREATE TABLE IF NOT EXISTS saved_outfits (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          item_ids TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS wear_log (
          id TEXT PRIMARY KEY NOT NULL,
          worn_on TEXT NOT NULL,
          item_ids TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
    }
    if (current < 2) {
      await db.execAsync(`
        ALTER TABLE items ADD COLUMN fit TEXT;
        ALTER TABLE items ADD COLUMN garment_length TEXT;
        ALTER TABLE items ADD COLUMN sleeve TEXT;
        ALTER TABLE items ADD COLUMN fabric TEXT;
      `);
    }
    if (current < 3) {
      await db.execAsync('ALTER TABLE items ADD COLUMN art TEXT;');
    }
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
