import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { loadDemoWardrobe } from '@/db/demo';
import { ALL_CATEGORIES, ALL_STATUSES, CATEGORY_LABEL, STATUS_LABEL, type Category, type Status } from '@/domain/types';
import { COLORS } from '@/domain/colors';
import { useItems } from '@/hooks/useWardrobe';
import { Button, Chip, ChipRow, EmptyState, Muted, Screen, StatusBadge, Thumb, Title } from '@/ui/components';
import { radius, space, useTheme } from '@/ui/theme';

export default function Wardrobe() {
  const t = useTheme();
  const { items, loading } = useItems();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | null>(null);
  const [status, setStatus] = useState<Status | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase('tr');
    return items.filter(
      (i) =>
        (!cat || i.category === cat) &&
        (!status || i.status === status) &&
        (!needle || i.name.toLocaleLowerCase('tr').includes(needle) || COLORS[i.color].label.toLocaleLowerCase('tr').includes(needle)),
    );
  }, [items, q, cat, status]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen>
        <Title sub={`${items.length} parça`}>Dolabım</Title>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.card, borderRadius: radius.pill, paddingHorizontal: 14, borderWidth: 1, borderColor: t.border }}>
          <Ionicons name="search" size={18} color={t.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Ara: ad ya da renk"
            placeholderTextColor={t.muted}
            accessibilityLabel="Dolapta ara"
            style={{ flex: 1, paddingVertical: 11, color: t.text, fontSize: 15 }}
          />
        </View>

        <ChipRow>
          <Chip label="Tümü" selected={!cat} onPress={() => setCat(null)} />
          {ALL_CATEGORIES.map((c) => (
            <Chip key={c} label={CATEGORY_LABEL[c]} selected={cat === c} onPress={() => setCat(cat === c ? null : c)} />
          ))}
        </ChipRow>
        <ChipRow>
          <Chip label="Her durum" selected={!status} onPress={() => setStatus(null)} />
          {ALL_STATUSES.map((s) => (
            <Chip key={s} label={STATUS_LABEL[s]} selected={status === s} onPress={() => setStatus(status === s ? null : s)} />
          ))}
        </ChipRow>

        {!loading && items.length === 0 ? (
          <EmptyState
            icon="camera-outline"
            title="Henüz parça yok"
            text="Sağ alttaki + düğmesiyle ilk kıyafetini ekle."
            action={<Button variant="soft" label="Örnek dolap yükle" onPress={() => loadDemoWardrobe()} />}
          />
        ) : filtered.length === 0 ? (
          <Muted>Bu filtreye uyan parça yok.</Muted>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {filtered.map((it) => (
              <Pressable
                key={it.id}
                accessibilityRole="button"
                accessibilityLabel={`${it.name}, ${STATUS_LABEL[it.status]}`}
                onPress={() => router.push({ pathname: '/item/[id]', params: { id: it.id } })}
                style={{ width: '47.5%', backgroundColor: t.card, borderRadius: radius.lg, padding: space.sm, gap: 6, borderWidth: 1, borderColor: t.border }}
              >
                <View style={{ alignItems: 'center' }}>
                  <Thumb item={it} size={140} />
                  {it.favorite ? (
                    <Ionicons name="heart" size={18} color={t.primary} style={{ position: 'absolute', top: 6, right: 6 }} />
                  ) : null}
                </View>
                <Text numberOfLines={1} style={{ color: t.text, fontWeight: '700', fontSize: 14 }}>{it.name}</Text>
                <Muted>{CATEGORY_LABEL[it.category]} · {COLORS[it.color].label}</Muted>
                <StatusBadge status={it.status} />
              </Pressable>
            ))}
          </View>
        )}
      </Screen>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Yeni parça ekle"
        onPress={() => router.push('/item/new')}
        style={{
          position: 'absolute',
          right: 20,
          bottom: 24,
          width: 58,
          height: 58,
          borderRadius: 29,
          backgroundColor: t.primary,
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 5,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
        }}
      >
        <Ionicons name="add" size={30} color={t.primaryText} />
      </Pressable>
    </View>
  );
}
