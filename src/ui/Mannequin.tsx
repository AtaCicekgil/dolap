import { View } from 'react-native';
import type { Item } from '@/domain/types';
import { GarmentArt } from './GarmentArt';

const W = 220;
const H = 400;
const CX = W / 2;
const SKIN = '#E7C9B0';

/**
 * Kombini bir silüet üzerinde gösterir. Parçalar fotoğraftan değil, ölçülerden SIFIRDAN üretilmiş
 * 2,5D nesnelerdir (src/ui/GarmentArt.tsx). `tilt` > 0 ise tüm sahne perspektifle hafifçe döner.
 */
export function Mannequin({ items, tilt = 0 }: { items: Item[]; tilt?: number }) {
  const by = (c: Item['category']) => items.find((i) => i.category === c);
  const top = by('top');
  const bottom = by('bottom');
  const dress = by('dress');
  const outer = by('outerwear');
  const shoes = by('shoes');
  const bag = by('bag');
  const acc = by('accessory');

  const abs = (l: number, t: number, w: number, h: number, z: number) =>
    ({ position: 'absolute', left: l, top: t, width: w, height: h, zIndex: z }) as const;

  return (
    <View
      accessible
      accessibilityLabel={`Kombin görünümü: ${items.map((i) => i.name).join(', ')}`}
      style={{
        width: W,
        height: H,
        alignSelf: 'center',
        transform: tilt ? [{ perspective: 900 }, { rotateY: `${-tilt}deg` }, { rotateX: `${tilt * 0.4}deg` }] : undefined,
      }}
    >
      {/* çıplak uzuvlar (arkada) */}
      {[-1, 1].map((d) => (
        <View key={`arm${d}`} style={{ position: 'absolute', left: CX + d * 56 - 8, top: 74, width: 16, height: 118, borderRadius: 8, backgroundColor: SKIN, zIndex: 0 }} />
      ))}
      {[-1, 1].map((d) => (
        <View key={`leg${d}`} style={{ position: 'absolute', left: CX + d * 26 - 12, top: 236, width: 24, height: 124, borderRadius: 10, backgroundColor: SKIN, zIndex: 0 }} />
      ))}
      <View style={{ position: 'absolute', left: CX - 22, top: 4, width: 44, height: 52, borderRadius: 22, backgroundColor: SKIN, zIndex: 0 }} />
      <View style={{ position: 'absolute', left: CX - 8, top: 46, width: 16, height: 26, backgroundColor: SKIN, zIndex: 0 }} />

      {outer ? <View style={abs(5, 36, 210, 210, 1)}><GarmentArt item={outer} width={210} height={210} /></View> : null}

      {dress ? (
        <View style={abs(20, 40, 180, 300, 2)}><GarmentArt item={dress} width={180} height={300} /></View>
      ) : (
        <>
          {bottom ? (
            <View style={abs(10, 150, 200, 215, 2)}><GarmentArt item={bottom} width={200} height={215} /></View>
          ) : null}
          {top ? <View style={abs(15, 40, 190, 190, 3)}><GarmentArt item={top} width={190} height={190} /></View> : null}
        </>
      )}

      {acc ? <View style={abs(55, 50, 110, 62, 4)}><GarmentArt item={acc} width={110} height={62} /></View> : null}
      {shoes
        ? [-1, 1].map((d) => (
            <View key={`sh${d}`} style={abs(CX + d * 26 - 46, 344, 100, 56, 4)}>
              <GarmentArt item={shoes} width={100} height={56} shadow={false} />
            </View>
          ))
        : null}
      {bag ? <View style={abs(138, 168, 78, 76, 5)}><GarmentArt item={bag} width={78} height={76} /></View> : null}
    </View>
  );
}
