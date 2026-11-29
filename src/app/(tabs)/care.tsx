import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { setStatus } from '@/db/repo';
import type { Item, Status } from '@/domain/types';
import { useItems } from '@/hooks/useWardrobe';
import { Button, Card, EmptyState, Muted, Screen, SectionTitle, Thumb, Title } from '@/ui/components';
import { radius, space, useTheme } from '@/ui/theme';

function Group({
  title,
  hint,
  items,
  actions,
}: {
  title: string;
  hint: string;
  items: Item[];
  actions: { label: string; to: Status; icon: 'water-outline' | 'flame-outline' | 'checkmark' }[];
}) {
  const t = useTheme();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setSel((p) => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const ids = sel.size ? [...sel].filter((id) => items.some((i) => i.id === id)) : items.map((i) => i.id);
  const apply = async (to: Status) => {
    await setStatus(ids, to);
    setSel(new Set());
  };

  return (
    <Card>
      <SectionTitle right={<Muted>{items.length} parça</Muted>}>{title}</SectionTitle>
      <Muted>{hint}</Muted>
      {items.length === 0 ? (
        <Muted>Burada parça yok.</Muted>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {items.map((it) => {
              const on = sel.has(it.id);
              return (
                <Pressable
                  key={it.id}
                  onPress={() => toggle(it.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={it.name}
                  style={{ width: 82, gap: 4, opacity: sel.size && !on ? 0.5 : 1 }}
                >
                  <View style={{ borderWidth: 2, borderColor: on ? t.primary : 'transparent', borderRadius: radius.md + 2 }}>
                    <Thumb item={it} size={78} />
                  </View>
                  <Text numberOfLines={2} style={{ color: t.text, fontSize: 11, textAlign: 'center' }}>{it.name}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
            {actions.map((a) => (
              <Button
                key={a.to}
                small
                icon={a.icon}
                label={`${sel.size ? `Seçilen (${sel.size})` : 'Hepsi'}: ${a.label}`}
                onPress={() => apply(a.to)}
              />
            ))}
          </View>
        </>
      )}
    </Card>
  );
}

export default function Care() {
  const { items } = useItems();
  const dirty = items.filter((i) => i.status === 'dirty');
  const iron = items.filter((i) => i.status === 'needs_ironing');
  const ready = items.filter((i) => i.status === 'clean' || i.status === 'ironed');

  return (
    <Screen>
      <Title sub={`${ready.length} parça giymeye hazır`}>Bakım</Title>
      {items.length === 0 ? (
        <EmptyState icon="water-outline" title="Bakım listen boş" text="Parça ekledikçe kirli ve ütü bekleyenleri burada yönetirsin." />
      ) : (
        <>
          <Group
            title="Çamaşıra gidecekler"
            hint="Dokunarak seç; hiçbirini seçmezsen işlem hepsine uygulanır."
            items={dirty}
            actions={[
              { label: 'Yıkandı, temiz', to: 'clean', icon: 'water-outline' },
              { label: 'Yıkandı, ütü bekliyor', to: 'needs_ironing', icon: 'flame-outline' },
            ]}
          />
          <Group
            title="Ütü bekleyenler"
            hint="Ütülediklerini işaretle; ütülü parçalar özel günler için hazır olur."
            items={iron}
            actions={[{ label: 'Ütülendi', to: 'ironed', icon: 'checkmark' }]}
          />
        </>
      )}
    </Screen>
  );
}
