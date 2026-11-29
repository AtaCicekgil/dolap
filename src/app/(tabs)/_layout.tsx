import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useTheme } from '@/ui/theme';

type IconName = keyof typeof Ionicons.glyphMap;
const tab = (title: string, icon: IconName, iconActive: IconName) => ({
  title,
  tabBarIcon: ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => (
    <Ionicons name={focused ? iconActive : icon} size={size} color={color as string} />
  ),
});

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.card, borderTopColor: t.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={tab('Bugün', 'sunny-outline', 'sunny')} />
      <Tabs.Screen name="wardrobe" options={tab('Dolabım', 'shirt-outline', 'shirt')} />
      <Tabs.Screen name="outfits" options={tab('Kombinler', 'sparkles-outline', 'sparkles')} />
      <Tabs.Screen name="care" options={tab('Bakım', 'water-outline', 'water')} />
      <Tabs.Screen name="discover" options={tab('Eksikler', 'bag-add-outline', 'bag-add')} />
    </Tabs>
  );
}
