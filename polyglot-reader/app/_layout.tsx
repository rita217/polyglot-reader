import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/useAppStore';
import { aiService } from '../src/services/aiService';
import { StyleSheet } from 'react-native';

export default function RootLayout() {
  const { loadAllData, settings } = useAppStore();

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (settings.openAIKey) {
      aiService.configure({ apiKey: settings.openAIKey });
    }
  }, [settings.openAIKey]);

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <StatusBar style={settings.theme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="reader/[id]" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
          <Stack.Screen name="exercises/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="vocabulary/index" options={{ headerShown: false }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
