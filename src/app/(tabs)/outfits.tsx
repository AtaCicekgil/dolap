import { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { deleteSavedOutfit } from '@/db/repo';
import { generateOutfits, totalOutfitCount } from '@/domain/outfits';
import { ALL_STYLES, STYLE_LABEL, type Style } from '@/domain/types';
import { useForecast } from '@/hooks/useForecast';
import { useItems, useSavedOutfits } from '@/hooks/useWardrobe';
import { saveOutfitPrompt, wearOutfit } from '@/ui/actions';
import { Button, Card, Chip, ChipRow, EmptyState, Muted, Screen, SectionTitle, Title } from '@/ui/components';
import { OutfitCard, PieceRow } from '@/ui/OutfitCard';
import { useTheme } from '@/ui/theme';

export default function Outfits() {
  const t = useTheme();
  const { items } = useItems();
  const saved = useSavedOutfits();
  const { data } = useForecast();
  const [style, setStyle] = useState<Style | null>(null);
  const [useWeather, setUseWeather] = useState(false);
  const [limit, setLimit] = useState(8);

  const weather = useWeather ? data?.days[0] ?? null : null;
  const outfits = useMemo(() => generateOutfits(items, { style, weather }, limit), [items, style, weather, limit]);
  const total = useMemo(() => totalOutfitCount(items, style), [items, style]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  return (
    <Screen>
      <Title sub={`Dolabınla toplam ${total} kombin kurulabiliyor`}>Kombinler</Title>

      <ChipRow>
        <Chip label="Tüm tarzlar" selected={!style} onPress={() => setStyle(null)} />
        {ALL_STYLES.map((s) => (
          <Chip key={s} label={STYLE_LABEL[s]} selected={style === s} onPress={() => setStyle(style === s ? null : s)} />
        ))}
      </ChipRow>
      <ChipRow>
        <Chip label="Havayı dikkate al" selected={useWeather} onPress={() => setUseWeather((x) => !x)} />
      </ChipRow>

      {items.length === 0 ? (
        <EmptyState icon="sparkles-outline" title="Önce birkaç parça ekle" text="Üst, alt ve ayakkabı eklediğinde kombinler burada görünür." />
      ) : outfits.length === 0 ? (
        <Card>
          <Text style={{ color: t.text, fontWeight: '700' }}>Hazır parçalarla kombin çıkmadı</Text>
          <Muted>Kirli parçalar kombine dahil edilmez. Bakım sekmesini kontrol et ya da Eksikler sekmesinden neye ihtiyacın olduğuna bak.</Muted>
        </Card>
      ) : (
        <>
          {outfits.map((o, i) => (
            <OutfitCard key={o.items.map((x) => x.id).join('-')} outfit={o} title={`Kombin ${i + 1}`} onWear={() => wearOutfit(o)} onSave={() => saveOutfitPrompt(o)} />
          ))}
          {outfits.length >= limit ? <Button variant="soft" label="Daha fazla göster" onPress={() => setLimit((l) => l + 8)} /> : null}
        </>
      )}

      {saved.length ? (
        <>
          <SectionTitle>Kayıtlı kombinlerim</SectionTitle>
          {saved.map((s) => {
            const parts = s.itemIds.map((id) => byId.get(id)).filter(Boolean) as NonNullable<ReturnType<typeof byId.get>>[];
            return (
              <Card key={s.id}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: t.text, fontWeight: '700', flex: 1 }} numberOfLines={1}>{s.name}</Text>
                  <Button
                    small
                    variant="ghost"
                    label="Sil"
                    onPress={() =>
                      Alert.alert('Kombin silinsin mi?', undefined, [
                        { text: 'Vazgeç', style: 'cancel' },
                        { text: 'Sil', style: 'destructive', onPress: () => deleteSavedOutfit(s.id) },
                      ])
                    }
                  />
                </View>
                {parts.length ? <PieceRow items={parts} /> : <Muted>Bu kombindeki parçalar silinmiş.</Muted>}
                {parts.some((p) => p.status === 'dirty') ? <Muted>⚠ Bazı parçalar şu an kirli.</Muted> : null}
              </Card>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}
