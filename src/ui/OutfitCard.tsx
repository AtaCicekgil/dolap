import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { RankedOutfit } from '@/domain/outfits';
import type { Item } from '@/domain/types';
import { Button, Card, Chip, Muted, Thumb } from './components';
import { Mannequin } from './Mannequin';
import { radius, space, useTheme } from './theme';

/** Puan rozeti: yüksek puan yeşil, orta sarı. */
function ScoreBadge({ score }: { score: number }) {
  const t = useTheme();
  const good = score >= 80;
  return (
    <View
      style={{
        backgroundColor: good ? t.goodSoft : t.warnSoft,
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <Text style={{ color: good ? t.good : t.warn, fontWeight: '800', fontSize: 12 }}>Uyum %{score}</Text>
    </View>
  );
}

export function PieceRow({ items }: { items: Item[] }) {
  const t = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md }}>
      {items.map((it) => (
        <Pressable
          key={it.id}
          onPress={() => router.push({ pathname: '/item/[id]', params: { id: it.id } })}
          accessibilityRole="button"
          accessibilityLabel={it.name}
          style={{ width: 84, gap: 4 }}
        >
          <Thumb item={it} size={84} />
          <Text numberOfLines={2} style={{ color: t.text, fontSize: 11, textAlign: 'center' }}>
            {it.name}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function OutfitCard({
  outfit,
  onWear,
  onSave,
  title,
}: {
  outfit: RankedOutfit;
  onWear?: () => void;
  onSave?: () => void;
  title?: string;
}) {
  const t = useTheme();
  const [view, setView] = useState<'parcalar' | 'manken'>('parcalar');
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>{title ?? 'Kombin'}</Text>
        <ScoreBadge score={outfit.score} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip label="Parçalar" selected={view === 'parcalar'} onPress={() => setView('parcalar')} />
        <Chip label="Manken" selected={view === 'manken'} onPress={() => setView('manken')} />
      </View>
      {view === 'manken' ? <Mannequin items={outfit.items} /> : <PieceRow items={outfit.items} />}
      <View style={{ gap: 4 }}>
        {outfit.reasons.slice(0, 3).map((r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Ionicons name="sparkles-outline" size={13} color={t.primary} />
            <Muted>{r}</Muted>
          </View>
        ))}
      </View>
      {onWear || onSave ? (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {onWear ? <Button small label="Bunu giydim" icon="checkmark" onPress={onWear} /> : null}
          {onSave ? <Button small variant="soft" label="Kaydet" icon="bookmark-outline" onPress={onSave} /> : null}
        </View>
      ) : null}
    </Card>
  );
}
