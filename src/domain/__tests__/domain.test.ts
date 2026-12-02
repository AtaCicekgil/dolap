import { describe, expect, it } from 'vitest';
import { colorHarmony } from '../colors';
import { suggestPurchases, wardrobeInsights } from '../gaps';
import { countOutfits, generateOutfits, needsOuterwear, pairScore, targetWarmth } from '../outfits';
import type { Item, Piece } from '../types';
import { parseForecast, weatherAdvice, weatherLabel } from '../weather';

let n = 0;
const item = (p: Partial<Item> & Pick<Item, 'category' | 'color'>): Item => ({
  id: `i${++n}`,
  name: `${p.category}-${p.color}`,
  pattern: 'duz',
  style: 'gunluk',
  warmth: 2,
  seasons: ['ilkbahar', 'yaz', 'sonbahar', 'kis'],
  fit: null,
  garmentLength: null,
  sleeve: null,
  fabric: null,
  art: null,
  status: 'clean',
  photoUri: null,
  favorite: false,
  wornCount: 0,
  wornSinceWash: 0,
  lastWornAt: null,
  notes: '',
  createdAt: '2026-01-01T00:00:00Z',
  ...p,
});

const piece = (i: Item): Piece => i;

describe('renk uyumu', () => {
  it('nötr her renkle uyumludur', () => {
    expect(colorHarmony('siyah', 'kirmizi').score).toBeGreaterThanOrEqual(85);
    expect(colorHarmony('bej', 'mor').score).toBeGreaterThanOrEqual(85);
  });
  it('çatışan tonlar düşük puan alır', () => {
    expect(colorHarmony('kirmizi', 'turkuaz').kind).toBe('zıt tonlar');
    expect(colorHarmony('turuncu', 'yesil').score).toBeLessThan(65);
    expect(colorHarmony('turuncu', 'mor').score).toBeLessThan(65);
  });
  it('tek renk uyumludur', () => {
    expect(colorHarmony('pembe', 'pembe').kind).toBe('tek renk');
  });
});

describe('çift uyumu', () => {
  it('spor ile davet birlikte giyilemez', () => {
    const a = piece(item({ category: 'top', color: 'siyah', style: 'spor' }));
    const b = piece(item({ category: 'shoes', color: 'siyah', style: 'sik' }));
    expect(pairScore(a, b)).toBe(-1);
  });
  it('iki farklı desen puan kırar', () => {
    const a = piece(item({ category: 'top', color: 'beyaz', pattern: 'cizgili' }));
    const b = piece(item({ category: 'bottom', color: 'siyah', pattern: 'cicekli' }));
    const c = piece(item({ category: 'bottom', color: 'siyah' }));
    expect(pairScore(a, b)).toBeLessThan(pairScore(a, c));
  });
});

describe('kombin sayımı', () => {
  const tshirt = item({ category: 'top', color: 'beyaz' });
  const jean = item({ category: 'bottom', color: 'jean' });
  const sneaker = item({ category: 'shoes', color: 'beyaz' });

  it('üst+alt+ayakkabıdan 1 kombin çıkar', () => {
    expect(countOutfits([tshirt, jean, sneaker])).toBe(1);
  });
  it('ayakkabı yoksa kombin yoktur', () => {
    expect(countOutfits([tshirt, jean])).toBe(0);
  });
  it('mevsimi ortak olmayan parçalar eşleşmez', () => {
    const summer = item({ category: 'top', color: 'beyaz', seasons: ['yaz'] });
    const winterBoot = item({ category: 'shoes', color: 'siyah', seasons: ['kis'] });
    expect(countOutfits([summer, jean, winterBoot])).toBe(0);
  });
  it('elbise tek başına ayakkabıyla kombin olur', () => {
    const dress = item({ category: 'dress', color: 'siyah', style: 'sik' });
    const heel = item({ category: 'shoes', color: 'siyah', style: 'sik' });
    expect(countOutfits([dress, heel])).toBe(1);
  });
  it('3 ten fazla canlı renk cezalandırılır', () => {
    const top = item({ category: 'top', color: 'kirmizi' });
    const bottom = item({ category: 'bottom', color: 'yesil' });
    const shoes = item({ category: 'shoes', color: 'mavi' });
    expect(countOutfits([top, bottom, shoes])).toBe(0);
  });
});

describe('eksik analizi', () => {
  it('topuklu ayakkabı şık parçalarla ek kombin açar', () => {
    const wardrobe = [
      item({ category: 'dress', color: 'siyah', style: 'sik' }),
      item({ category: 'top', color: 'krem', style: 'sik' }),
      item({ category: 'bottom', color: 'siyah', style: 'sik' }),
      item({ category: 'shoes', color: 'siyah', style: 'gunluk' }),
    ];
    const s = suggestPurchases(wardrobe, 40);
    const heel = s.find((x) => x.candidate.key === 'topuklu-siyah');
    expect(heel).toBeDefined();
    expect(heel!.extraOutfits).toBeGreaterThan(0);
    // Sıralama azalan olmalı.
    for (let i = 1; i < s.length; i++) expect(s[i - 1].extraOutfits).toBeGreaterThanOrEqual(s[i].extraOutfits);
  });
  it('dolapta zaten olan parçayı tekrar önermez', () => {
    const wardrobe = [
      item({ category: 'dress', color: 'siyah', style: 'sik' }),
      item({ category: 'shoes', color: 'siyah', style: 'sik' }),
    ];
    const keys = suggestPurchases(wardrobe, 40).map((x) => x.candidate.key);
    expect(keys).not.toContain('topuklu-siyah');
  });
  it('eksik kategori için içgörü verir', () => {
    const ins = wardrobeInsights([item({ category: 'top', color: 'beyaz' })]);
    expect(ins.some((i) => i.text.includes('ayakkabın yok'))).toBe(true);
  });
});

describe('hava durumu ve kombin üretimi', () => {
  const wardrobe = [
    item({ category: 'top', color: 'krem', warmth: 4, seasons: ['sonbahar', 'kis'] }),
    item({ category: 'top', color: 'beyaz', warmth: 1, seasons: ['yaz'] }),
    item({ category: 'bottom', color: 'jean', warmth: 3, seasons: ['ilkbahar', 'sonbahar', 'kis', 'yaz'] }),
    item({ category: 'shoes', color: 'siyah', warmth: 4, seasons: ['sonbahar', 'kis', 'ilkbahar', 'yaz'] }),
    item({ category: 'outerwear', color: 'camel', warmth: 5, seasons: ['kis', 'sonbahar'] }),
  ];
  const cold = { tempC: 2, minC: -1, maxC: 5, rainChance: 70, windKmh: 10, code: 61, label: 'Yağmurlu', date: '2026-12-01' };
  const hot = { tempC: 31, minC: 24, maxC: 34, rainChance: 0, windKmh: 5, code: 0, label: 'Açık', date: '2026-07-01' };

  it('soğukta kalın üst + dış giyim önerir', () => {
    const [best] = generateOutfits(wardrobe, { weather: cold });
    expect(best).toBeDefined();
    expect(best.base.some((b) => b.color === 'krem')).toBe(true);
    expect(best.outerwear?.color).toBe('camel');
  });
  it('kirli parçaları kullanmaz', () => {
    const dirty = wardrobe.map((w) => (w.category === 'shoes' ? { ...w, status: 'dirty' as const } : w));
    expect(generateOutfits(dirty, { weather: cold })).toHaveLength(0);
  });
  it('sıcakta dış giyim gerekmez', () => {
    expect(needsOuterwear(hot)).toBe(false);
    expect(needsOuterwear(cold)).toBe(true);
  });
  it('hedef kalınlık sıcaklıkla azalır', () => {
    expect(targetWarmth(30)).toBeLessThan(targetWarmth(15));
    expect(targetWarmth(15)).toBeLessThan(targetWarmth(2));
  });
  it('Open-Meteo yanıtını ayrıştırır', () => {
    const [d] = parseForecast({
      daily: {
        time: ['2026-12-01'],
        weather_code: [61],
        apparent_temperature_max: [8],
        apparent_temperature_min: [2],
        precipitation_probability_max: [80],
        wind_speed_10m_max: [20],
      },
    });
    expect(d.label).toBe('Yağmurlu');
    expect(d.tempC).toBeCloseTo(5.6);
    expect(weatherAdvice(d).join(' ')).toMatch(/şemsiye/);
    expect(weatherLabel(0)).toBe('Açık');
  });
});

describe('kalıp ve kumaş kuralları', () => {
  it('bol üst + bol alt, bol üst + dar alttan düşük puan alır', () => {
    const shoes = item({ category: 'shoes', color: 'beyaz' });
    const topB = item({ category: 'top', color: 'beyaz', fit: 'bol' });
    const botB = item({ category: 'bottom', color: 'siyah', fit: 'bol' });
    const botD = item({ category: 'bottom', color: 'siyah', fit: 'dar' });
    const a = generateOutfits([topB, botB, shoes], {}, 1)[0];
    const b = generateOutfits([topB, botD, shoes], {}, 1)[0];
    expect(a.score).toBeLessThan(b.score);
  });
  it('uzun üst + uzun alt puan kırar', () => {
    const shoes = item({ category: 'shoes', color: 'beyaz' });
    const top = item({ category: 'top', color: 'beyaz', garmentLength: 'uzun' });
    const long = item({ category: 'bottom', color: 'siyah', garmentLength: 'uzun' });
    const mid = item({ category: 'bottom', color: 'siyah', garmentLength: 'orta' });
    expect(generateOutfits([top, long, shoes], {}, 1)[0].score).toBeLessThan(generateOutfits([top, mid, shoes], {}, 1)[0].score);
  });
  it('sıcakta triko, soğukta keten cezalandırılır', () => {
    const hotW = { tempC: 31, minC: 24, maxC: 34, rainChance: 0, windKmh: 5, code: 0, label: 'Açık', date: '2026-07-01' };
    const coldW = { tempC: 5, minC: 2, maxC: 8, rainChance: 0, windKmh: 5, code: 3, label: 'Kapalı', date: '2026-12-01' };
    const bottom = item({ category: 'bottom', color: 'jean' });
    const shoes = item({ category: 'shoes', color: 'beyaz' });
    const knit = item({ category: 'top', color: 'bej', fabric: 'triko', warmth: 1 });
    const cotton = item({ category: 'top', color: 'bej', fabric: 'pamuk', warmth: 1 });
    expect(generateOutfits([knit, bottom, shoes], { weather: hotW }, 1)[0].score).toBeLessThan(
      generateOutfits([cotton, bottom, shoes], { weather: hotW }, 1)[0].score,
    );
    const linen = item({ category: 'top', color: 'bej', fabric: 'keten', warmth: 4 });
    const wool = item({ category: 'top', color: 'bej', fabric: 'yun', warmth: 4 });
    expect(generateOutfits([linen, bottom, shoes], { weather: coldW }, 1)[0].score).toBeLessThan(
      generateOutfits([wool, bottom, shoes], { weather: coldW }, 1)[0].score,
    );
  });
});
