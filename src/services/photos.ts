import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { randomUUID } from 'expo-crypto';

export type PhotoSource = 'camera' | 'library';

export class PhotoPermissionError extends Error {}

/** Kamera ya da galeriden fotoğraf seçer, küçültür ve uygulamanın kalıcı klasörüne kaydeder. */
export async function pickAndStorePhoto(source: PhotoSource): Promise<string | null> {
  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new PhotoPermissionError('Kamera izni verilmedi. Ayarlardan izin verebilirsin.');
    result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 1 });
  } else {
    result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 1 });
  }
  if (result.canceled || !result.assets?.[0]) return null;
  return storePhoto(result.assets[0].uri);
}

/** Fotoğrafı 1024px genişliğe indirip JPEG olarak kalıcı dizine kopyalar. */
export async function storePhoto(sourceUri: string): Promise<string> {
  const ref = await ImageManipulator.manipulate(sourceUri).resize({ width: 1024 }).renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.82 });

  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create();
  const dest = new File(dir, `${randomUUID()}.jpg`);
  new File(saved.uri).copy(dest);
  return dest.uri;
}

/** Silme hatası uygulamayı bozmasın. */
export function removePhoto(uri: string | null) {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    /* yoksay */
  }
}
