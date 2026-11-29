import { Image } from 'expo-image';
import { useState } from 'react';
import { Alert, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { COLORS, COLOR_KEYS } from '@/domain/colors';
import {
  ALL_CATEGORIES,
  ALL_PATTERNS,
  ALL_SEASONS,
  ALL_STATUSES,
  ALL_STYLES,
  CATEGORY_LABEL,
  PATTERN_LABEL,
  SEASON_LABEL,
  STATUS_LABEL,
  STYLE_LABEL,
  type Category,
  type NewItem,
  type Season,
} from '@/domain/types';
import { PhotoPermissionError, pickAndStorePhoto, removePhoto, type PhotoSource } from '@/services/photos';
import { Button, Card, Chip, ChipWrap, Muted, SectionTitle } from './components';
import { radius, space, useTheme } from './theme';

/** Kategoriye göre makul varsayılan kalınlık ve mevsimler. */
const DEFAULTS: Record<Category, { warmth: number; seasons: Season[] }> = {
  top: { warmth: 2, seasons: ['ilkbahar', 'yaz', 'sonbahar'] },
  bottom: { warmth: 3, seasons: ['ilkbahar', 'sonbahar', 'kis', 'yaz'] },
  dress: { warmth: 2, seasons: ['ilkbahar', 'yaz', 'sonbahar'] },
  outerwear: { warmth: 4, seasons: ['sonbahar', 'kis'] },
  shoes: { warmth: 2, seasons: ['ilkbahar', 'yaz', 'sonbahar', 'kis'] },
  bag: { warmth: 2, seasons: ['ilkbahar', 'yaz', 'sonbahar', 'kis'] },
  accessory: { warmth: 1, seasons: ['ilkbahar', 'yaz', 'sonbahar', 'kis'] },
};

export const emptyItem = (): NewItem => ({
  name: '',
  category: 'top',
  color: 'siyah',
  pattern: 'duz',
  style: 'gunluk',
  warmth: DEFAULTS.top.warmth,
  seasons: DEFAULTS.top.seasons,
  status: 'clean',
  photoUri: null,
});

const WARMTH_LABEL = ['', 'Çok ince', 'İnce', 'Orta', 'Kalın', 'Çok kalın'];

export function ItemForm({
  initial,
  submitLabel,
  onSubmit,
  onDelete,
}: {
  initial: NewItem;
  submitLabel: string;
  onSubmit: (v: NewItem) => Promise<void>;
  onDelete?: () => void;
}) {
  const t = useTheme();
  const [v, setV] = useState<NewItem>(initial);
  const [busy, setBusy] = useState(false);
  const [nameTouched, setNameTouched] = useState(!!initial.name);
  const [newPhoto, setNewPhoto] = useState<string | null>(null);

  const set = <K extends keyof NewItem>(k: K, val: NewItem[K]) => setV((p) => ({ ...p, [k]: val }));

  const setCategory = (c: Category) =>
    setV((p) => ({
      ...p,
      category: c,
      warmth: DEFAULTS[c].warmth,
      seasons: DEFAULTS[c].seasons,
      name: nameTouched ? p.name : '',
    }));

  const takePhoto = async (src: PhotoSource) => {
    try {
      const uri = await pickAndStorePhoto(src);
      if (!uri) return;
      if (newPhoto) removePhoto(newPhoto);
      setNewPhoto(uri);
      set('photoUri', uri);
    } catch (e) {
      Alert.alert('Fotoğraf eklenemedi', e instanceof PhotoPermissionError ? e.message : 'Bir sorun oluştu, tekrar dene.');
    }
  };

  const autoName = `${COLORS[v.color].label} ${CATEGORY_LABEL[v.category].toLocaleLowerCase('tr')}`;
  const toggleSeason = (s: Season) =>
    set('seasons', v.seasons.includes(s) ? v.seasons.filter((x) => x !== s) : [...v.seasons, s]);

  const submit = async () => {
    if (v.seasons.length === 0) {
      Alert.alert('Mevsim seç', 'Parçanın giyildiği en az bir mevsim seçmelisin.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ ...v, name: v.name.trim() || autoName });
    } catch {
      Alert.alert('Kaydedilemedi', 'Parça kaydedilirken bir sorun oluştu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.lg }}>
      <Card>
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel="Fotoğraf ekle"
          onPress={() =>
            Alert.alert('Fotoğraf ekle', undefined, [
              { text: 'Fotoğraf çek', onPress: () => takePhoto('camera') },
              { text: 'Galeriden seç', onPress: () => takePhoto('library') },
              { text: 'Vazgeç', style: 'cancel' },
            ])
          }
          style={{
            height: 220,
            borderRadius: radius.lg,
            backgroundColor: t.soft,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {v.photoUri ? (
            <Image source={{ uri: v.photoUri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          ) : (
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 34 }}>📷</Text>
              <Text style={{ color: t.primary, fontWeight: '700' }}>Fotoğraf çek ya da seç</Text>
              <Muted>Düz zeminde, tek parça çekersen en iyi sonucu alırsın</Muted>
            </View>
          )}
        </Pressable>
        {v.photoUri ? <Button small variant="ghost" label="Fotoğrafı değiştir" icon="camera" onPress={() => takePhoto('camera')} /> : null}
      </Card>

      <Card>
        <SectionTitle>Ne tür bir parça?</SectionTitle>
        <ChipWrap>
          {ALL_CATEGORIES.map((c) => (
            <Chip key={c} label={CATEGORY_LABEL[c]} selected={v.category === c} onPress={() => setCategory(c)} />
          ))}
        </ChipWrap>

        <SectionTitle>Renk</SectionTitle>
        <ChipWrap>
          {COLOR_KEYS.map((c) => (
            <Chip key={c} label={COLORS[c].label} color={COLORS[c].hex} selected={v.color === c} onPress={() => set('color', c)} />
          ))}
        </ChipWrap>

        <SectionTitle>Ad</SectionTitle>
        <TextInput
          value={v.name}
          onChangeText={(x) => {
            setNameTouched(true);
            set('name', x);
          }}
          placeholder={autoName}
          placeholderTextColor={t.muted}
          accessibilityLabel="Parça adı"
          style={{ borderWidth: 1, borderColor: t.border, borderRadius: radius.md, padding: 12, color: t.text, backgroundColor: t.bg, fontSize: 15 }}
        />
      </Card>

      <Card>
        <SectionTitle>Tarz</SectionTitle>
        <ChipWrap>
          {ALL_STYLES.map((s) => (
            <Chip key={s} label={STYLE_LABEL[s]} selected={v.style === s} onPress={() => set('style', s)} />
          ))}
        </ChipWrap>
        <SectionTitle>Desen</SectionTitle>
        <ChipWrap>
          {ALL_PATTERNS.map((p) => (
            <Chip key={p} label={PATTERN_LABEL[p]} selected={v.pattern === p} onPress={() => set('pattern', p)} />
          ))}
        </ChipWrap>
        <SectionTitle>Kalınlık: {WARMTH_LABEL[v.warmth]}</SectionTitle>
        <ChipWrap>
          {[1, 2, 3, 4, 5].map((w) => (
            <Chip key={w} label={WARMTH_LABEL[w]} selected={v.warmth === w} onPress={() => set('warmth', w)} />
          ))}
        </ChipWrap>
        <SectionTitle>Mevsimler</SectionTitle>
        <ChipWrap>
          {ALL_SEASONS.map((s) => (
            <Chip key={s} label={SEASON_LABEL[s]} selected={v.seasons.includes(s)} onPress={() => toggleSeason(s)} />
          ))}
        </ChipWrap>
      </Card>

      <Card>
        <SectionTitle>Durum</SectionTitle>
        <ChipWrap>
          {ALL_STATUSES.map((s) => (
            <Chip key={s} label={STATUS_LABEL[s]} selected={v.status === s} onPress={() => set('status', s)} />
          ))}
        </ChipWrap>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: t.text, fontSize: 15 }}>Favori</Text>
          <Switch value={!!v.favorite} onValueChange={(x) => set('favorite', x)} accessibilityLabel="Favori" />
        </View>
      </Card>

      <Button label={submitLabel} icon="checkmark" onPress={submit} loading={busy} />
      {onDelete ? <Button variant="danger" label="Parçayı sil" icon="trash-outline" onPress={onDelete} /> : null}
    </View>
  );
}
