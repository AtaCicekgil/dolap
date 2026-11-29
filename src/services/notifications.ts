import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getSetting, setSetting } from '@/db/repo';
import { generateOutfits } from '@/domain/outfits';
import type { Item, WeatherSnapshot } from '@/domain/types';
import { weatherAdvice } from '@/domain/weather';

const ENABLED_KEY = 'notif_enabled';
const HOUR_KEY = 'notif_hour';
const GROUP = 'morning-brief';

export function configureNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Günlük kombin',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export async function getNotificationPrefs() {
  const [enabled, hour] = await Promise.all([getSetting(ENABLED_KEY), getSetting(HOUR_KEY)]);
  return { enabled: enabled === '1', hour: hour ? parseInt(hour, 10) : 8 };
}

export async function setNotificationPrefs(enabled: boolean, hour: number): Promise<boolean> {
  if (enabled) {
    await ensureChannel();
    const cur = await Notifications.getPermissionsAsync();
    const granted = cur.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) {
      await setSetting(ENABLED_KEY, '0');
      return false;
    }
  }
  await setSetting(ENABLED_KEY, enabled ? '1' : '0');
  await setSetting(HOUR_KEY, String(hour));
  if (!enabled) await cancelBriefs();
  return true;
}

async function cancelBriefs() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter((n) => (n.content.data as { group?: string } | undefined)?.group === GROUP)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Önümüzdeki günler için sabah bildirimlerini planlar. İçerik, o günün tahminine ve
 * o anki temiz/ütülü parçalara göre hazırlanır. Uygulama her açıldığında yenilenir.
 */
export async function scheduleBriefs(items: Item[], days: WeatherSnapshot[]) {
  const prefs = await getNotificationPrefs();
  if (!prefs.enabled) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await ensureChannel();
  await cancelBriefs();

  const now = new Date();
  for (const day of days) {
    const when = new Date(`${day.date}T00:00:00`);
    when.setHours(prefs.hour, 0, 0, 0);
    if (when.getTime() <= now.getTime() + 60_000) continue;

    const best = generateOutfits(items, { weather: day }, 1)[0];
    const tips = weatherAdvice(day);
    const diff = Math.round((new Date(`${ymd(when)}T00:00:00`).getTime() - new Date(`${ymd(now)}T00:00:00`).getTime()) / 86_400_000);
    const when_ = diff <= 0 ? 'Bugün' : diff === 1 ? 'Yarın' : `${diff} gün sonra`;
    const title = `${when_} ${Math.round(day.tempC)}°C, ${day.label.toLowerCase()}`;
    const body = best
      ? `Öneri: ${[...best.base, best.shoes, best.outerwear].filter(Boolean).map((p) => p!.name).join(' + ')}.${tips[0] ? ' ' + tips[0] : ''}`
      : tips[0] ?? 'Dolabına göz at; bugün için kombin hazırlayalım.';
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { group: GROUP } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'default' },
    });
  }
}
