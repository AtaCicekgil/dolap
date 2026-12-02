import { Image } from 'expo-image';
import { View, type ViewStyle } from 'react-native';
import { COLORS } from '../domain/colors';
import type { Item } from '@/domain/types';
import { useTheme } from './theme';

const W = 220;
const H = 400;
const CX = W / 2;
const SKIN = '#E7C9B0';

/** Parçanın fotoğrafı varsa onu, yoksa rengini gösteren dolgu. */
function Fill({ item, style }: { item: Item; style: ViewStyle }) {
  const border = { borderWidth: 1, borderColor: '#00000022' };
  if (item.photoUri) {
    return (
      <View style={[style, border, { overflow: 'hidden' }]}>
        <Image source={{ uri: item.photoUri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
      </View>
    );
  }
  return <View style={[style, border, { backgroundColor: COLORS[item.color].hex }]} />;
}

const sleeveH = (s: Item['sleeve'], fallback: 'kolsuz' | 'kisa' | 'uzun') => {
  const v = s ?? fallback;
  return v === 'kolsuz' ? 0 : v === 'kisa' ? 40 : 112;
};

/**
 * Kombini bir silüet üzerinde gösterir. Kol ve boy bilgisi (ayrıntı kartı) varsa ona göre çizer;
 * yoksa makul varsayılanlar kullanır. Bu bir gösterimdir: gerçek vücut/kumaş modellemesi değildir.
 */
export function Mannequin({ items }: { items: Item[] }) {
  const t = useTheme();
  const by = (c: Item['category']) => items.find((i) => i.category === c);
  const top = by('top');
  const bottom = by('bottom');
  const dress = by('dress');
  const outer = by('outerwear');
  const shoes = by('shoes');
  const bag = by('bag');
  const acc = by('accessory');

  const SHOULDER_Y = 64;
  const TORSO_H = 116;
  const FOOT_Y = H - 40;

  // Üst gövde / elbise
  const upper = dress ?? top;
  const upperW = dress ? 112 : 108;
  const dressH = dress ? (dress.garmentLength === 'kisa' ? 130 : dress.garmentLength === 'uzun' ? 250 : 190) : 0;
  const upperH = dress ? dressH : TORSO_H;
  const hemY = SHOULDER_Y + upperH;

  // Alt: bacaklar
  const legTop = SHOULDER_Y + TORSO_H - 6;
  const legLen = bottom
    ? bottom.garmentLength === 'kisa' ? 70 : bottom.garmentLength === 'uzun' ? FOOT_Y - legTop : 130
    : 0;
  const legW = bottom?.fit === 'bol' ? 58 : bottom?.fit === 'dar' ? 44 : 50;
  // Etek ayrı bir tür olarak tutulmuyor; adında "etek" geçiyorsa tek blok çizilir.
  const isSkirt = !!bottom && /etek/i.test(bottom.name);
  const skirtLen = bottom?.garmentLength === 'kisa' ? 60 : bottom?.garmentLength === 'uzun' ? 175 : 115;
  const bottomEnd = bottom ? legTop + (isSkirt ? skirtLen : Math.min(legLen, FOOT_Y - legTop)) : hemY;

  // Çıplak bacak: parçanın bittiği yerden ayakkabıya
  const skinFrom = dress ? hemY : bottomEnd;

  return (
    <View
      accessible
      accessibilityLabel={`Kombin görünümü: ${items.map((i) => i.name).join(', ')}`}
      style={{ width: W, height: H, alignSelf: 'center' }}
    >
      {/* çıplak bacaklar */}
      {[-1, 1].map((d) => (
        <View
          key={`leg${d}`}
          style={{
            position: 'absolute',
            left: CX + d * 28 - 11,
            top: skinFrom - 2,
            width: 22,
            height: Math.max(0, FOOT_Y - skinFrom + 4),
            backgroundColor: SKIN,
            borderRadius: 8,
          }}
        />
      ))}

      {/* baş ve boyun */}
      <View style={{ position: 'absolute', left: CX - 22, top: 6, width: 44, height: 50, borderRadius: 22, backgroundColor: SKIN }} />
      <View style={{ position: 'absolute', left: CX - 8, top: 48, width: 16, height: 22, backgroundColor: SKIN }} />

      {/* dış giyim (arkada) */}
      {outer ? (
        <>
          <Fill item={outer} style={{ position: 'absolute', left: CX - 68, top: SHOULDER_Y - 4, width: 136, height: Math.max(upperH, TORSO_H) + 34, borderRadius: 16, opacity: 0.96 }} />
          {[-1, 1].map((d) => (
            <Fill
              key={`os${d}`}
              item={outer}
              style={{ position: 'absolute', left: CX + d * 78 - 16, top: SHOULDER_Y, width: 32, height: Math.max(48, sleeveH(outer.sleeve, 'uzun')), borderRadius: 14 }}
            />
          ))}
        </>
      ) : null}

      {/* alt giyim */}
      {bottom && !dress && isSkirt ? (
        <Fill
          item={bottom}
          style={{ position: 'absolute', left: CX - 62, top: legTop, width: 124, height: skirtLen, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 }}
        />
      ) : null}
      {bottom && !dress && !isSkirt
        ? [-1, 1].map((d) => (
            <Fill
              key={`b${d}`}
              item={bottom}
              style={{
                position: 'absolute',
                left: CX + d * (legW / 2 + 2) - legW / 2,
                top: legTop,
                width: legW,
                height: Math.min(legLen, FOOT_Y - legTop),
                borderBottomLeftRadius: 10,
                borderBottomRightRadius: 10,
              }}
            />
          ))
        : null}

      {/* üst ya da elbise */}
      {upper ? (
        <>
          <Fill
            item={upper}
            style={{
              position: 'absolute',
              left: CX - upperW / 2,
              top: SHOULDER_Y,
              width: upperW,
              height: upperH,
              borderTopLeftRadius: 18,
              borderTopRightRadius: 18,
              borderBottomLeftRadius: dress ? 26 : 8,
              borderBottomRightRadius: dress ? 26 : 8,
              zIndex: 2,
            }}
          />
          {!outer
            ? [-1, 1].map((d) => {
                const h = sleeveH(upper.sleeve, dress ? 'kolsuz' : 'kisa');
                return h ? (
                  <Fill
                    key={`s${d}`}
                    item={upper}
                    style={{ position: 'absolute', left: CX + d * (upperW / 2 + 12) - 14, top: SHOULDER_Y + 2, width: 28, height: h, borderRadius: 12, zIndex: 1 }}
                  />
                ) : null;
              })
            : null}
        </>
      ) : null}

      {/* aksesuar (boyun) */}
      {acc ? (
        <View style={{ position: 'absolute', left: CX - 18, top: 56, width: 36, height: 14, borderRadius: 7, backgroundColor: COLORS[acc.color].hex, borderWidth: 1, borderColor: '#00000022', zIndex: 3 }} />
      ) : null}

      {/* ayakkabı */}
      {shoes
        ? [-1, 1].map((d) => (
            <Fill key={`sh${d}`} item={shoes} style={{ position: 'absolute', left: CX + d * 28 - 26, top: FOOT_Y, width: 52, height: 26, borderRadius: 12 }} />
          ))
        : null}

      {/* çanta */}
      {bag ? (
        <>
          <View style={{ position: 'absolute', left: W - 62, top: 178, width: 26, height: 22, borderWidth: 3, borderColor: t.muted, borderBottomWidth: 0, borderTopLeftRadius: 13, borderTopRightRadius: 13 }} />
          <Fill item={bag} style={{ position: 'absolute', left: W - 74, top: 196, width: 50, height: 40, borderRadius: 8, zIndex: 3 }} />
        </>
      ) : null}
    </View>
  );
}
