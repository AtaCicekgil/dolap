import { Alert } from 'react-native';
import { markWorn, saveOutfit } from '@/db/repo';
import type { RankedOutfit } from '@/domain/outfits';

/** Kombini giyildi olarak işaretler; kirlenen parçaları bildirir. */
export async function wearOutfit(outfit: RankedOutfit) {
  const { madeDirty } = await markWorn(outfit.items.map((i) => i.id));
  const names = outfit.items.filter((i) => madeDirty.includes(i.id)).map((i) => i.name);
  Alert.alert(
    'Keyifle giy!',
    names.length ? `Çamaşıra ayrıldı: ${names.join(', ')}.` : 'Giyim kaydın güncellendi.',
  );
}

export async function saveOutfitPrompt(outfit: RankedOutfit) {
  const name = outfit.items.slice(0, 2).map((i) => i.name).join(' + ');
  await saveOutfit(name, outfit.items.map((i) => i.id));
  Alert.alert('Kaydedildi', 'Kombin "Kombinler" sekmesindeki kayıtlılar bölümüne eklendi.');
}
