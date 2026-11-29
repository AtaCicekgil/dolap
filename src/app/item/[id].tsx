import { router, useLocalSearchParams, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { deleteItem, getItem, updateItem } from '@/db/repo';
import type { Item } from '@/domain/types';
import { removePhoto } from '@/services/photos';
import { Muted, Screen } from '@/ui/components';
import { ItemForm } from '@/ui/ItemForm';
import { useTheme } from '@/ui/theme';

export default function EditItem() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Item | null | undefined>(undefined);

  useEffect(() => {
    getItem(id).then(setItem);
  }, [id]);

  if (item === undefined) return <Screen><Muted>Yükleniyor…</Muted></Screen>;
  if (item === null) return <Screen><Text style={{ color: t.text }}>Bu parça bulunamadı.</Text></Screen>;

  return (
    <Screen>
      <Stack.Screen options={{ title: item.name }} />
      <Muted>{`${item.wornCount} kez giyildi${item.lastWornAt ? ` · son giyim ${new Date(item.lastWornAt).toLocaleDateString('tr-TR')}` : ''}`}</Muted>
      <ItemForm
        initial={item}
        submitLabel="Değişiklikleri kaydet"
        onSubmit={async (v) => {
          if (item.photoUri && item.photoUri !== v.photoUri) removePhoto(item.photoUri);
          await updateItem(item.id, v);
          router.back();
        }}
        onDelete={() =>
          Alert.alert('Parça silinsin mi?', `"${item.name}" dolabından kalıcı olarak silinecek.`, [
            { text: 'Vazgeç', style: 'cancel' },
            {
              text: 'Sil',
              style: 'destructive',
              onPress: async () => {
                removePhoto(item.photoUri);
                await deleteItem(item.id);
                router.back();
              },
            },
          ])
        }
      />
    </Screen>
  );
}
