import { useEffect, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { loadDemoWardrobe } from '@/db/demo';
import { getNotificationPrefs, setNotificationPrefs } from '@/services/notifications';
import { Button, Card, Chip, ChipWrap, Muted, Screen, SectionTitle } from '@/ui/components';
import { useTheme } from '@/ui/theme';

const HOURS = [6, 7, 8, 9, 10];

export default function Settings() {
  const t = useTheme();
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState(8);

  useEffect(() => {
    getNotificationPrefs().then((p) => {
      setEnabled(p.enabled);
      setHour(p.hour);
    });
  }, []);

  const apply = async (e: boolean, h: number) => {
    const ok = await setNotificationPrefs(e, h);
    if (!ok) {
      setEnabled(false);
      Alert.alert('Bildirim izni yok', 'Günlük kombin uyarısı için telefon ayarlarından bildirimlere izin ver.');
      return;
    }
    setEnabled(e);
    setHour(h);
  };

  return (
    <Screen>
      <Card>
        <SectionTitle>Günlük kombin uyarısı</SectionTitle>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: t.text, flex: 1, fontSize: 15 }}>Her sabah hava durumuna göre kombin bildirimi al</Text>
          <Switch value={enabled} onValueChange={(v) => apply(v, hour)} accessibilityLabel="Günlük kombin uyarısı" />
        </View>
        {enabled ? (
          <>
            <Muted>Saat</Muted>
            <ChipWrap>
              {HOURS.map((h) => (
                <Chip key={h} label={`${String(h).padStart(2, '0')}:00`} selected={hour === h} onPress={() => apply(true, h)} />
              ))}
            </ChipWrap>
          </>
        ) : null}
        <Muted>
          Bildirimler, uygulamayı açtığında hazırlanan önümüzdeki günlerin tahminine göre planlanır. Birkaç gün hiç açmazsan eski tahmin kalır.
        </Muted>
      </Card>

      <Card>
        <SectionTitle>Veriler</SectionTitle>
        <Muted>Parçaların ve fotoğrafların şimdilik yalnızca bu telefonda saklanır; uygulamayı silersen kaybolur.</Muted>
        <Button variant="soft" label="Örnek parçaları ekle" onPress={() => loadDemoWardrobe().then(() => Alert.alert('Eklendi', 'Örnek dolap yüklendi.'))} />
      </Card>

      <Card>
        <SectionTitle>Hakkında</SectionTitle>
        <Muted>Hava durumu Open-Meteo üzerinden alınır. Konum yalnızca hava tahmini için kullanılır ve cihazdan çıkmaz; sadece koordinatlar tahmin servisine gönderilir.</Muted>
      </Card>
    </Screen>
  );
}
