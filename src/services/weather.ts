import * as Location from 'expo-location';
import { getSetting, setSetting } from '@/db/repo';
import type { WeatherSnapshot } from '@/domain/types';
import { fetchForecast } from '@/domain/weather';

const CACHE_KEY = 'weather_cache';
const FRESH_MS = 60 * 60 * 1000;
/** Konum izni yoksa kullanılan varsayılan: İstanbul. */
const FALLBACK = { lat: 41.0082, lon: 28.9784 };

export interface ForecastResult {
  days: WeatherSnapshot[];
  /** Gerçek konum yerine varsayılan şehir kullanıldı. */
  usedFallbackLocation: boolean;
  /** Ağ yoksa eski veri gösterildi. */
  stale: boolean;
}

interface Cache {
  at: number;
  days: WeatherSnapshot[];
  fallback: boolean;
}

async function readCache(): Promise<Cache | null> {
  try {
    const raw = await getSetting(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Cache) : null;
  } catch {
    return null;
  }
}

async function currentCoords(): Promise<{ lat: number; lon: number; fallback: boolean }> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.granted) {
      const last = await Location.getLastKnownPositionAsync();
      const pos = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
      return { lat: pos.coords.latitude, lon: pos.coords.longitude, fallback: false };
    }
  } catch {
    /* varsayılana düş */
  }
  return { ...FALLBACK, fallback: true };
}

/** 4 günlük tahmin; 1 saat önbelleğe alınır, ağ yoksa eski veriyi döner. */
export async function loadForecast(force = false): Promise<ForecastResult> {
  const cache = await readCache();
  if (!force && cache && Date.now() - cache.at < FRESH_MS) {
    return { days: cache.days, usedFallbackLocation: cache.fallback, stale: false };
  }
  try {
    const c = await currentCoords();
    const days = await fetchForecast(c.lat, c.lon, 4);
    await setSetting(CACHE_KEY, JSON.stringify({ at: Date.now(), days, fallback: c.fallback } satisfies Cache));
    return { days, usedFallbackLocation: c.fallback, stale: false };
  } catch (e) {
    if (cache) return { days: cache.days, usedFallbackLocation: cache.fallback, stale: true };
    throw e;
  }
}
