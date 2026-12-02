import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as jpeg from 'jpeg-js';
import { base64ToBytes } from '@/domain/base64';
import { analyzeImage, type GarmentAnalysis } from '@/domain/vision';

/**
 * Kayıtlı bir fotoğrafı cihazda analiz eder: 96px genişliğe küçült → JPEG çöz → renk/desen/kırışıklık tahmini.
 * İnternet ve ücretli servis gerekmez. Hata olursa null döner; çağıran taraf elle seçime düşer.
 */
export async function analyzePhoto(uri: string): Promise<GarmentAnalysis | null> {
  try {
    const ref = await ImageManipulator.manipulate(uri).resize({ width: 96 }).renderAsync();
    const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.92, base64: true });
    if (!saved.base64) return null;
    const raw = jpeg.decode(base64ToBytes(saved.base64), { useTArray: true });
    return analyzeImage(raw);
  } catch {
    return null;
  }
}
