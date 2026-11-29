import type { WeatherSnapshot } from './types';

/** WMO hava kodu → Türkçe açıklama. */
export function weatherLabel(code: number): string {
  if (code === 0) return 'Açık';
  if (code <= 2) return 'Parçalı bulutlu';
  if (code === 3) return 'Kapalı';
  if (code === 45 || code === 48) return 'Sisli';
  if (code >= 51 && code <= 57) return 'Çisenti';
  if (code >= 61 && code <= 67) return 'Yağmurlu';
  if (code >= 71 && code <= 77) return 'Karlı';
  if (code >= 80 && code <= 82) return 'Sağanak';
  if (code === 85 || code === 86) return 'Kar sağanağı';
  if (code >= 95) return 'Gök gürültülü fırtına';
  return 'Değişken';
}

interface OpenMeteoDaily {
  time: string[];
  weather_code: number[];
  apparent_temperature_max: number[];
  apparent_temperature_min: number[];
  precipitation_probability_max: (number | null)[];
  wind_speed_10m_max: number[];
}

/** Open-Meteo günlük yanıtından gün gün özet çıkarır. */
export function parseForecast(json: { daily?: OpenMeteoDaily }): WeatherSnapshot[] {
  const d = json.daily;
  if (!d) throw new Error('Hava durumu verisi alınamadı');
  return d.time.map((date, i) => {
    const max = d.apparent_temperature_max[i];
    const min = d.apparent_temperature_min[i];
    const code = d.weather_code[i];
    return {
      date,
      code,
      label: weatherLabel(code),
      minC: min,
      maxC: max,
      // Gündüz daha uzun süre dışarıda olunur: ağırlık gün ortalamasının biraz üstünde.
      tempC: min + (max - min) * 0.6,
      rainChance: d.precipitation_probability_max[i] ?? 0,
      windKmh: d.wind_speed_10m_max[i],
    };
  });
}

export async function fetchForecast(lat: number, lon: number, days = 3): Promise<WeatherSnapshot[]> {
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
    '&daily=weather_code,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,wind_speed_10m_max' +
    `&timezone=auto&forecast_days=${days}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Hava durumu servisi hata verdi (${res.status})`);
  return parseForecast(await res.json());
}

/** Kullanıcıya gösterilecek kısa hava uyarıları. */
export function weatherAdvice(w: WeatherSnapshot): string[] {
  const tips: string[] = [];
  if (w.tempC < 5) tips.push('Çok soğuk: kalın mont, atkı ve bere al.');
  else if (w.tempC < 12) tips.push('Soğuk: palto ya da kalın bir ceket önerilir.');
  else if (w.tempC < 18) tips.push('Serin: hırka ya da ceket yanında olsun.');
  else if (w.tempC >= 30) tips.push('Çok sıcak: ince, açık renk ve nefes alan kumaşlar seç.');
  if (w.rainChance >= 50) tips.push(`Yağış ihtimali %${Math.round(w.rainChance)}: şemsiye al, suya dayanıklı ayakkabı giy.`);
  if (w.windKmh > 35) tips.push('Rüzgâr kuvvetli: uçuşan etek ve elbiseler yerine daha dengeli parçalar seç.');
  if (w.maxC - w.minC >= 10) tips.push('Gün içi sıcaklık farkı yüksek: katmanlı giyin.');
  return tips;
}
