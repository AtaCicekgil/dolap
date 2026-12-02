import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { COLORS, COLOR_KEYS } from '@/domain/colors';
import {
  ALL_CATEGORIES,
  ALL_FABRICS,
  ALL_FITS,
  ALL_LENGTHS,
  ALL_PATTERNS,
  ALL_SLEEVES,
  ALL_SEASONS,
  ALL_STATUSES,
  ALL_STYLES,
  CATEGORY_LABEL,
  FABRIC_LABEL,
  FIT_LABEL,
  LENGTH_LABEL,
  PATTERN_LABEL,
  SLEEVE_LABEL,
  SEASON_LABEL,
  STATUS_LABEL,
  STYLE_LABEL,
  type Category,
  type NewItem,
  type Season,
} from '@/domain/types';
import { AUTOFILL_MIN_CONFIDENCE, type GarmentAnalysis, type WrinkleLevel } from '@/domain/vision';
import { analyzePhoto } from '@/services/analyze';
import { GarmentArt } from './GarmentArt';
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
const WRINKLE_LABEL: Record<WrinkleLevel, string> = {
  smooth: 'pürüzsüz görünüyor',
  light: 'hafif kırışık olabilir',
  heavy: 'belirgin kırışık görünüyor',
  unknown: 'ölçülemedi',
};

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
  const [analyzing, setAnalyzing] = useState(false);
  const [report, setReport] = useState<{ lines: string[]; ok: boolean } | null>(null);

  const set = <K extends keyof NewItem>(k: K, val: NewItem[K]) => setV((p) => ({ ...p, [k]: val }));

  const setCategory = (c: Category) =>
    setV((p) => ({
      ...p,
      category: c,
      warmth: DEFAULTS[c].warmth,
      seasons: DEFAULTS[c].seasons,
      name: nameTouched ? p.name : '',
      fit: null,
      garmentLength: null,
      sleeve: null,
      art: p.art ? { ...p.art, silhouette: null } : null,
    }));

  /** Fotoğraftan renk/desen/kırışıklık tahmini; yeterince güvenliyse formu doldurur, hep düzeltilebilir. */
  const runAnalysis = async (uri: string) => {
    setAnalyzing(true);
    setReport(null);
    try {
      const reading = await analyzePhoto(uri);
      const a: GarmentAnalysis | null = reading?.analysis ?? null;
      if (!reading || !a || !a.usable) {
        setReport({ ok: false, lines: [...(a?.notes ?? ['Fotoğraf otomatik okunamadı.']), 'Rengi ve türü aşağıdan seçebilirsin.'] });
        return;
      }
      const lines: string[] = [];
      const patch: Partial<NewItem> = {};
      if (a.colorConfidence >= AUTOFILL_MIN_CONFIDENCE) {
        patch.color = a.color;
        lines.push(`Renk: ${COLORS[a.color].label} (%${Math.round(a.colorConfidence * 100)} emin)`);
      } else {
        lines.push(`Renk net okunamadı (en yakın: ${COLORS[a.color].label}); lütfen sen seç.`);
      }
      if (a.patternConfidence >= AUTOFILL_MIN_CONFIDENCE || a.pattern === 'duz') {
        patch.pattern = a.pattern;
        lines.push(`Desen: ${PATTERN_LABEL[a.pattern]}`);
      } else {
        lines.push(`Desen belirsiz (olası: ${PATTERN_LABEL[a.pattern]}).`);
      }
      if (a.wrinkle !== 'unknown') {
        lines.push(`Kırışıklık: ${WRINKLE_LABEL[a.wrinkle]}`);
        if (a.wrinkle === 'heavy' && (v.status === 'clean' || v.status === 'ironed')) {
          patch.status = 'needs_ironing';
          lines.push('Durum "Ütü bekliyor" olarak işaretlendi.');
        }
      }
      // Yeni nesne için yalnızca ölçüler saklanır (piksel değil).
      patch.art = { silhouette: reading.silhouette, secondary: a.secondaryColor, stripe: a.stripe };
      lines.push(
        reading.silhouette
          ? 'Şekil ölçüldü: nesne bu ölçülerle sıfırdan çizildi.'
          : 'Şekil ölçülemedi (zemin düz değil); varsayılan kalıpla çizildi.',
      );
      setV((p) => ({ ...p, ...patch }));
      setReport({ ok: true, lines: [...lines, ...a.notes] });
    } finally {
      setAnalyzing(false);
    }
  };

  const takePhoto = async (src: PhotoSource) => {
    try {
      const uri = await pickAndStorePhoto(src);
      if (!uri) return;
      if (newPhoto) removePhoto(newPhoto);
      setNewPhoto(uri);
      set('photoUri', uri);
      runAnalysis(uri);
    } catch (e) {
      Alert.alert('Fotoğraf eklenemedi', e instanceof PhotoPermissionError ? e.message : 'Bir sorun oluştu, tekrar dene.');
    }
  };

  const hasFit = ['top', 'bottom', 'dress', 'outerwear'].includes(v.category);
  const hasLength = hasFit;
  const hasSleeve = ['top', 'dress', 'outerwear'].includes(v.category);
  const hasFabric = v.category !== 'accessory';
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
        {analyzing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ActivityIndicator color={t.primary} />
            <Muted>Fotoğraf okunuyor…</Muted>
          </View>
        ) : null}
        {report ? (
          <View style={{ backgroundColor: report.ok ? t.infoSoft : t.warnSoft, borderRadius: radius.md, padding: space.md, gap: 4 }}>
            <Text style={{ color: report.ok ? t.info : t.warn, fontWeight: '700', fontSize: 13 }}>
              {report.ok ? 'Fotoğraftan tahmin (yanlışsa aşağıdan düzelt)' : 'Otomatik okuma yapılamadı'}
            </Text>
            {report.lines.map((l) => (
              <Text key={l} style={{ color: t.text, fontSize: 13 }}>• {l}</Text>
            ))}
          </View>
        ) : null}
        {v.photoUri && !analyzing ? (
          <Button small variant="soft" label="Fotoğrafı yeniden analiz et" icon="scan-outline" onPress={() => runAnalysis(v.photoUri!)} />
        ) : null}
      </Card>

      <Card>
        <SectionTitle>Dolabında böyle görünecek</SectionTitle>
        <View style={{ alignItems: 'center', backgroundColor: t.soft, borderRadius: radius.lg, paddingVertical: space.md }}>
          <GarmentArt
            item={{
              id: 'form-preview',
              name: v.name.trim() || autoName,
              category: v.category,
              color: v.color,
              pattern: v.pattern,
              warmth: v.warmth,
              status: v.status,
              art: v.art ?? null,
              fit: v.fit,
              garmentLength: v.garmentLength,
              sleeve: v.sleeve,
              fabric: v.fabric,
            }}
            width={210}
            height={210}
          />
        </View>
        <Muted>
          {v.art?.silhouette
            ? 'Fotoğraftan alınan ölçülerle sıfırdan çizildi; fotoğrafın hiçbir pikseli kullanılmadı.'
            : 'Varsayılan kalıpla çizildi. Düz zeminde fotoğraf çekersen şekil de fotoğrafa benzer.'}
        </Muted>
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
        <SectionTitle>Ayrıntılar (isteğe bağlı)</SectionTitle>
        <Muted>Bunları doldurdukça kombin önerileri iyileşir; yeniden dokununca seçim kalkar.</Muted>
        {hasFit ? (
          <>
            <Text style={{ color: t.text, fontWeight: '600' }}>Kalıp</Text>
            <ChipWrap>
              {ALL_FITS.map((f) => (
                <Chip key={f} label={FIT_LABEL[f]} selected={v.fit === f} onPress={() => set('fit', v.fit === f ? null : f)} />
              ))}
            </ChipWrap>
          </>
        ) : null}
        {hasLength ? (
          <>
            <Text style={{ color: t.text, fontWeight: '600' }}>Boy</Text>
            <ChipWrap>
              {ALL_LENGTHS.map((l) => (
                <Chip key={l} label={LENGTH_LABEL[l]} selected={v.garmentLength === l} onPress={() => set('garmentLength', v.garmentLength === l ? null : l)} />
              ))}
            </ChipWrap>
          </>
        ) : null}
        {hasSleeve ? (
          <>
            <Text style={{ color: t.text, fontWeight: '600' }}>Kol</Text>
            <ChipWrap>
              {ALL_SLEEVES.map((l) => (
                <Chip key={l} label={SLEEVE_LABEL[l]} selected={v.sleeve === l} onPress={() => set('sleeve', v.sleeve === l ? null : l)} />
              ))}
            </ChipWrap>
          </>
        ) : null}
        {hasFabric ? (
          <>
            <Text style={{ color: t.text, fontWeight: '600' }}>Kumaş</Text>
            <ChipWrap>
              {ALL_FABRICS.map((f) => (
                <Chip key={f} label={FABRIC_LABEL[f]} selected={v.fabric === f} onPress={() => set('fabric', v.fabric === f ? null : f)} />
              ))}
            </ChipWrap>
          </>
        ) : null}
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
