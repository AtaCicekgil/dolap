import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { loadDemoWardrobe } from '@/db/demo';
import { generateOutfits } from '@/domain/outfits';
import { isReady, STYLE_LABEL, ALL_STYLES, type Style } from '@/domain/types';
import { weatherAdvice } from '@/domain/weather';
import { useForecast } from '@/hooks/useForecast';
import { useItems } from '@/hooks/useWardrobe';
import { scheduleBriefs } from '@/services/notifications';
import { wearOutfit, saveOutfitPrompt } from '@/ui/actions';
import { Button, Card, Chip, ChipRow, EmptyState, Muted, Screen, SectionTitle, Title } from '@/ui/components';
import { OutfitCard } from '@/ui/OutfitCard';
import { space, useTheme } from '@/ui/theme';

export default function Today() {
  const t = useTheme();
  const { items, loading } = useItems();
  const { data, error, loading: wLoading, refresh } = useForecast();
  const [style, setStyle] = useState<Style | null>(null);

  const today = data?.days[0] ?? null;
  const tomorrow = data?.days[1] ?? null;

  const outfits = useMemo(() => generateOutfits(items, { weather: today, style }, 3), [items, today, style]);
  const tomorrowBest = useMemo(
    () => (tomorrow ? generateOutfits(items, { weather: tomorrow }, 1)[0] : undefined),
    [items, tomorrow],
  );

  // Bildirimleri güncel tahmin ve dolap durumuyla yeniden planla.
  useEffect(() => {
    if (data && items.length) scheduleBriefs(items, data.days).catch(() => {});
  }, [data, items]);

  const readyCount = items.filter((i) => isReady(i.status)).length;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Title sub="Bugünün havasına göre önerilen kombinler">Bugün ne giysem?</Title>
        <Pressable accessibilityRole="button" accessibilityLabel="Ayarlar" onPress={() => router.push('/settings')} hitSlop={12}>
          <Ionicons name="settings-outline" size={24} color={t.muted} />
        </Pressable>
      </View>

      {!loading && items.length === 0 ? (
        <EmptyState
          icon="shirt-outline"
          title="Dolabın henüz boş"
          text="Kıyafetlerinin fotoğrafını çek, uygulama onları düzenlesin ve her gün sana kombin önersin."
          action={
            <View style={{ gap: space.sm, alignItems: 'center' }}>
              <Button label="İlk parçanı ekle" icon="camera" onPress={() => router.push('/item/new')} />
              <Button variant="ghost" label="Örnek dolapla dene" onPress={() => loadDemoWardrobe()} />
            </View>
          }
        />
      ) : (
        <>
          <Card>
            {today ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View>
                    <Text style={{ color: t.text, fontSize: 40, fontWeight: '800' }}>{Math.round(today.tempC)}°</Text>
                    <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>{today.label}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Muted>En düşük {Math.round(today.minC)}° · en yüksek {Math.round(today.maxC)}°</Muted>
                    <Muted>Yağış %{Math.round(today.rainChance)} · Rüzgâr {Math.round(today.windKmh)} km/s</Muted>
                    {data?.usedFallbackLocation ? <Muted>Konum kapalı: İstanbul gösteriliyor</Muted> : null}
                    {data?.stale ? <Muted>Çevrimdışı: son kayıtlı veri</Muted> : null}
                  </View>
                </View>
                {weatherAdvice(today).map((tip) => (
                  <View key={tip} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: t.infoSoft, padding: 10, borderRadius: 12 }}>
                    <Ionicons name="information-circle" size={18} color={t.info} />
                    <Text style={{ color: t.info, fontSize: 13, flex: 1 }}>{tip}</Text>
                  </View>
                ))}
              </>
            ) : wLoading ? (
              <Muted>Hava durumu yükleniyor…</Muted>
            ) : (
              <View style={{ gap: space.sm }}>
                <Muted>{error ?? 'Hava durumu alınamadı.'} Kombinler hava bilgisi olmadan hazırlanır.</Muted>
                <Button small variant="soft" label="Tekrar dene" icon="refresh" onPress={() => refresh(true)} />
              </View>
            )}
          </Card>

          <ChipRow>
            <Chip label="Hepsi" selected={style === null} onPress={() => setStyle(null)} />
            {ALL_STYLES.map((s) => (
              <Chip key={s} label={STYLE_LABEL[s]} selected={style === s} onPress={() => setStyle(s)} />
            ))}
          </ChipRow>

          <SectionTitle>Senin için {outfits.length ? 'öneriler' : ''}</SectionTitle>
          {outfits.length === 0 ? (
            <Card>
              <Text style={{ color: t.text, fontWeight: '700' }}>Şu an uygun kombin çıkmadı</Text>
              <Muted>
                {readyCount === 0
                  ? 'Temiz ya da ütülü parça yok. Bakım sekmesinden yıkananları temiz olarak işaretle.'
                  : 'Hazır parçalarla bu hava ve tarz için uyumlu bir kombin kurulamadı. Farklı bir tarz dene ya da Eksikler sekmesine göz at.'}
              </Muted>
            </Card>
          ) : (
            outfits.map((o, i) => (
              <OutfitCard
                key={o.items.map((x) => x.id).join('-')}
                outfit={o}
                title={i === 0 ? 'En iyi öneri' : `Alternatif ${i}`}
                onWear={() => wearOutfit(o)}
                onSave={() => saveOutfitPrompt(o)}
              />
            ))
          )}

          {tomorrow ? (
            <Card>
              <Text style={{ color: t.text, fontWeight: '700' }}>
                Yarın: {Math.round(tomorrow.tempC)}°C, {tomorrow.label.toLowerCase()}
              </Text>
              <Muted>
                {tomorrowBest
                  ? `Şimdilik hazır parçalarla: ${[...tomorrowBest.base, tomorrowBest.shoes, tomorrowBest.outerwear]
                      .filter(Boolean)
                      .map((p) => p!.name)
                      .join(' + ')}`
                  : 'Yarın için hazır bir kombin yok; çamaşırları kontrol et.'}
              </Muted>
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}
