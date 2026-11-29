import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@/domain/colors';
import { CATEGORY_LABEL, STATUS_LABEL, type Category, type Item, type Status } from '@/domain/types';
import { radius, space, useTheme } from './theme';

// ---------------------------------------------------------------------------
export function Screen({
  children,
  scroll = true,
  padded = true,
  contentStyle,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pad = padded ? space.lg : 0;
  if (!scroll) {
    return <View style={[{ flex: 1, backgroundColor: t.bg, padding: pad }, contentStyle]}>{children}</View>;
  }
  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[{ padding: pad, paddingBottom: insets.bottom + space.xl, gap: space.lg }, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 2 }}>
      <Text style={{ color: t.text, fontSize: 26, fontWeight: '800' }}>{children}</Text>
      {sub ? <Text style={{ color: t.muted, fontSize: 14 }}>{sub}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>{children}</Text>
      {right}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: t.card,
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: t.border,
          padding: space.lg,
          gap: space.md,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// ---------------------------------------------------------------------------
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  small,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'soft' | 'ghost' | 'danger';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
}) {
  const t = useTheme();
  const bg = { primary: t.primary, soft: t.soft, ghost: 'transparent', danger: t.badSoft }[variant];
  const fg = { primary: t.primaryText, soft: t.primary, ghost: t.muted, danger: t.bad }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: bg,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        borderRadius: radius.pill,
        paddingVertical: small ? 8 : 13,
        paddingHorizontal: small ? 14 : 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      })}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 13 : 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={{
        paddingVertical: 7,
        paddingHorizontal: 13,
        borderRadius: radius.pill,
        backgroundColor: selected ? t.primary : t.card,
        borderWidth: 1,
        borderColor: selected ? t.primary : t.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      {color ? (
        <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color, borderWidth: 1, borderColor: t.border }} />
      ) : null}
      <Text style={{ color: selected ? t.primaryText : t.text, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: 2 }}>
      {children}
    </ScrollView>
  );
}

export function ChipWrap({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>;
}

// ---------------------------------------------------------------------------
const STATUS_ICON: Record<Status, keyof typeof Ionicons.glyphMap> = {
  clean: 'checkmark-circle',
  ironed: 'shirt',
  needs_ironing: 'flame',
  dirty: 'water',
};

export function StatusBadge({ status }: { status: Status }) {
  const t = useTheme();
  const tone = {
    clean: [t.goodSoft, t.good],
    ironed: [t.infoSoft, t.info],
    needs_ironing: [t.warnSoft, t.warn],
    dirty: [t.badSoft, t.bad],
  }[status];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: tone[0],
        paddingVertical: 3,
        paddingHorizontal: 8,
        borderRadius: radius.pill,
        alignSelf: 'flex-start',
      }}
    >
      <Ionicons name={STATUS_ICON[status]} size={12} color={tone[1]} />
      <Text style={{ color: tone[1], fontSize: 11, fontWeight: '700' }}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}

const CATEGORY_ICON: Record<Category, keyof typeof Ionicons.glyphMap> = {
  top: 'shirt-outline',
  bottom: 'resize-outline',
  dress: 'rose-outline',
  outerwear: 'snow-outline',
  shoes: 'footsteps-outline',
  bag: 'bag-handle-outline',
  accessory: 'diamond-outline',
};

export const categoryIcon = (c: Category) => CATEGORY_ICON[c];

/** Fotoğraf varsa onu, yoksa rengi ve kategori simgesini gösterir. */
export function Thumb({ item, size = 72 }: { item: Pick<Item, 'photoUri' | 'color' | 'category' | 'name'>; size?: number }) {
  const t = useTheme();
  const hex = COLORS[item.color].hex;
  const dark = ['siyah', 'lacivert', 'kahve', 'bordo', 'jean', 'mor', 'zeytin'].includes(item.color);
  if (item.photoUri) {
    return (
      <Image
        source={{ uri: item.photoUri }}
        accessibilityLabel={item.name}
        style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: t.border }}
        contentFit="cover"
      />
    );
  }
  return (
    <View
      accessibilityLabel={item.name}
      style={{
        width: size,
        height: size,
        borderRadius: radius.md,
        backgroundColor: hex,
        borderWidth: 1,
        borderColor: t.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={CATEGORY_ICON[item.category]} size={size * 0.4} color={dark ? '#FFFFFFCC' : '#00000088'} />
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl * 1.5 }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={34} color={t.primary} />
      </View>
      <Text style={{ color: t.text, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
      <Text style={{ color: t.muted, fontSize: 14, textAlign: 'center', maxWidth: 300 }}>{text}</Text>
      {action}
    </View>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text style={{ color: t.muted, fontSize: 13 }}>{children}</Text>;
}

export { CATEGORY_LABEL };
