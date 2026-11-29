import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { suggestPurchases, wardrobeInsights } from '@/domain/gaps';
import { COLORS } from '@/domain/colors';
import { CATEGORY_LABEL, STYLE_LABEL } from '@/domain/types';
import { totalOutfitCount } from '@/domain/outfits';
import { useItems } from '@/hooks/useWardrobe';
import { Card, EmptyState, Muted, Screen, SectionTitle, Title } from '@/ui/components';
import { radius, useTheme } from '@/ui/theme';

export default function Discover() {
  const t = useTheme();
  const { items } = useItems();
  const suggestions = useMemo(() => suggestPurchases(items, 8), [items]);
  const insights = useMemo(() => wardrobeInsights(items), [items]);
  const total = useMemo(() => totalOutfitCount(items), [items]);

  return (
    <Screen>
      <Title sub="Neyi alırsan en çok yeni kombin kurarsın?">Eksikler</Title>

      {items.length === 0 ? (
        <EmptyState icon="bag-add-outline" title="Önce dolabını tanıyalım" text="Birkaç parça ekle; hangi alışverişin sana en çok kombin kazandıracağını hesaplayalım." />
      ) : (
        <>
          <Card>
            <Text style={{ color: t.muted, fontSize: 13 }}>Şu an kurabildiğin kombin</Text>
            <Text style={{ color: t.primary, fontSize: 40, fontWeight: '800' }}>{total}</Text>
          </Card>

          {insights.length ? (
            <Card>
              <SectionTitle>Dolap notları</SectionTitle>
              {insights.map((i) => (
                <View key={i.text} style={{ flexDirection: 'row', gap: 8 }}>
                  <Ionicons name={i.kind === 'missing-category' ? 'alert-circle' : 'bulb'} size={18} color={i.kind === 'missing-category' ? t.warn : t.info} />
                  <Text style={{ color: t.text, fontSize: 14, flex: 1 }}>{i.text}</Text>
                </View>
              ))}
            </Card>
          ) : null}

          <SectionTitle>Alışveriş önerileri</SectionTitle>
          {suggestions.length === 0 ? (
            <Muted>Şimdilik öneri çıkmadı. Daha fazla parça (özellikle ayakkabı, üst ve alt) ekledikçe öneriler belirginleşir.</Muted>
          ) : (
            suggestions.map((s, i) => (
              <Card key={s.candidate.key}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: COLORS[s.candidate.color].hex, borderWidth: 1, borderColor: t.border }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>{i + 1}. {s.candidate.name}</Text>
                    <Muted>{CATEGORY_LABEL[s.candidate.category]} · {STYLE_LABEL[s.candidate.style]}</Muted>
                  </View>
                  <View style={{ backgroundColor: t.goodSoft, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Text style={{ color: t.good, fontWeight: '800' }}>+{s.extraOutfits}</Text>
                  </View>
                </View>
                <Text style={{ color: t.text, fontSize: 14 }}>
                  {`Bunu alırsan ${s.extraOutfits} kombin daha yapabilirsin (toplam ${s.totalAfter}).`}
                </Text>
              </Card>
            ))
          )}
        </>
      )}
    </Screen>
  );
}
