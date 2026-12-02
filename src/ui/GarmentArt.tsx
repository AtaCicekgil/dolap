import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { COLORS } from '@/domain/colors';
import { contrastOf, shade } from '@/domain/colorMath';
import { buildFolds, buildPattern } from '@/domain/garmentPattern';
import { buildGeometry } from '@/domain/garmentShape';
import type { Item } from '@/domain/types';

export type ArtItem = Pick<
  Item,
  'id' | 'name' | 'category' | 'color' | 'pattern' | 'warmth' | 'status' | 'art'
> &
  Partial<Pick<Item, 'fit' | 'garmentLength' | 'sleeve' | 'fabric'>>;

const safeId = (s: string) => s.replace(/[^A-Za-z0-9]/g, '_');

/**
 * Parçanın SIFIRDAN üretilmiş 2,5D nesnesi. Fotoğraftan yalnızca ölçüler (silüet, renk, desen, sıklık)
 * alınır; çizim tamamen vektördür: ışık-gölge, desen, dikiş, kıvrım ve yumuşak gölge dahil.
 * `tilt` > 0 ise nesne perspektifle hafifçe döndürülür (2,5D hissi).
 */
export function GarmentArt({
  item,
  width,
  height,
  tilt = 0,
  shadow = true,
}: {
  item: ArtItem;
  width: number;
  height: number;
  tilt?: number;
  shadow?: boolean;
}) {
  const geo = useMemo(
    () =>
      buildGeometry({
        category: item.category,
        name: item.name,
        fit: item.fit,
        garmentLength: item.garmentLength,
        sleeve: item.sleeve,
        warmth: item.warmth,
        silhouette: item.art?.silhouette ?? null,
      }),
    [item.category, item.name, item.fit, item.garmentLength, item.sleeve, item.warmth, item.art?.silhouette],
  );

  const main = COLORS[item.color].hex;
  const second = item.art?.secondary ? COLORS[item.art.secondary].hex : contrastOf(main);
  const third = shade(main, 0.5);
  const edge = shade(main, -0.42);
  const id = safeId(item.id);
  const wrinkled = item.status === 'needs_ironing';

  const patternShapes = useMemo(
    () => buildPattern({ pattern: item.pattern, stripe: item.art?.stripe ?? null, w: geo.w, h: geo.h, seed: item.id, color2: second, color3: third }),
    [item.pattern, item.art?.stripe, geo.w, geo.h, item.id, second, third],
  );
  const folds = useMemo(
    () => (geo.kind === 'bag' || geo.kind === 'accessory' ? [] : buildFolds(geo.w, geo.h, item.id, wrinkled ? 1 : 0)),
    [geo.kind, geo.w, geo.h, item.id, wrinkled],
  );

  const shiny = item.fabric === 'saten' || item.fabric === 'deri';
  const ribbed = item.fabric === 'triko';
  const denim = item.fabric === 'denim';

  // Yatayda ortalı: içerik 0..w, sağda gölge payı kadar boşluk
  const vb = `-15 -6 ${geo.w + 30} ${geo.h + 28}`;

  return (
    <View
      accessible
      accessibilityLabel={item.name}
      style={{
        width,
        height,
        transform: tilt ? [{ perspective: 700 }, { rotateY: `${-tilt}deg` }, { rotateX: `${tilt * 0.5}deg` }] : undefined,
      }}
    >
      <Svg width={width} height={height} viewBox={vb} preserveAspectRatio="xMidYMid meet">
        <Defs>
          <LinearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={shade(main, 0.2)} />
            <Stop offset="0.5" stopColor={main} />
            <Stop offset="1" stopColor={shade(main, -0.26)} />
          </LinearGradient>
          <LinearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0.35">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop offset="0.38" stopColor="#FFFFFF" stopOpacity={shiny ? 0.45 : 0.14} />
            <Stop offset="0.62" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
          <ClipPath id={`${id}c`}>
            <Path d={geo.outline} />
          </ClipPath>
        </Defs>

        {shadow
          ? [
              { dx: 5, dy: 7, o: 0.1 },
              { dx: 9, dy: 12, o: 0.07 },
              { dx: 14, dy: 18, o: 0.04 },
            ].map((s) => <Path key={s.dx} d={geo.outline} fill="#000" opacity={s.o} transform={`translate(${s.dx} ${s.dy})`} />)
          : null}

        <Path d={geo.outline} fill={`url(#${id}g)`} />

        <G clipPath={`url(#${id}c)`}>
          {patternShapes.map((s, i) =>
            s.kind === 'rect' ? (
              <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill={s.fill} opacity={s.opacity} />
            ) : (
              <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} opacity={s.opacity} />
            ),
          )}
          {ribbed
            ? Array.from({ length: Math.ceil(geo.w / 5) }, (_, i) => (
                <Rect key={`r${i}`} x={i * 5} y={0} width={1.4} height={geo.h} fill="#000" opacity={0.08} />
              ))
            : null}
          {folds.map((fo, i) => (
            <Path
              key={i}
              d={fo.d}
              fill="none"
              stroke={fo.tone === 'dark' ? '#000' : '#fff'}
              strokeWidth={fo.tone === 'dark' ? 2.2 : 1.6}
              strokeLinecap="round"
              opacity={fo.tone === 'dark' ? (wrinkled ? 0.18 : 0.07) : wrinkled ? 0.22 : 0.09}
            />
          ))}
          <Rect x={-15} y={-6} width={geo.w + 30} height={geo.h + 28} fill={`url(#${id}s)`} />
        </G>

        {geo.strokes.map((s, i) =>
          s.kind === 'detail' ? (
            <Path key={i} d={s.d} fill="none" stroke={edge} strokeWidth={6} strokeLinecap="round" opacity={0.85} />
          ) : (
            <Path
              key={i}
              d={s.d}
              fill="none"
              stroke={denim && s.kind !== 'neck' ? '#E7B25A' : edge}
              strokeWidth={s.kind === 'neck' ? 1.7 : 1.3}
              strokeDasharray={denim && s.kind !== 'neck' ? '3 2.4' : undefined}
              strokeLinecap="round"
              opacity={s.kind === 'neck' ? 0.65 : 0.5}
            />
          ),
        )}
        {geo.dots.map((d, i) => (
          <Circle key={i} cx={d.x} cy={d.y} r={d.r} fill={edge} opacity={0.75} />
        ))}

        <Path d={geo.outline} fill="none" stroke={edge} strokeWidth={1.4} opacity={0.6} />
        <Path d={geo.outline} fill="none" stroke="#fff" strokeWidth={1} opacity={0.22} transform="translate(-0.9 -0.9)" />
      </Svg>
    </View>
  );
}
