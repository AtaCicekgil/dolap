import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { configureNotifications } from '@/services/notifications';
import { useTheme } from '@/ui/theme';

configureNotifications();

export default function RootLayout() {
  const t = useTheme();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: t.bg },
            headerTintColor: t.text,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: t.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="item/new" options={{ title: 'Yeni parça', presentation: 'modal' }} />
          <Stack.Screen name="item/[id]" options={{ title: 'Parça' }} />
          <Stack.Screen name="settings" options={{ title: 'Ayarlar' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
