import { PlaywriteDEGrund_400Regular } from '@expo-google-fonts/playwrite-de-grund/400Regular';
import { PTSans_400Regular } from '@expo-google-fonts/pt-sans/400Regular';
import { PTSans_700Bold } from '@expo-google-fonts/pt-sans/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [loaded, error] = useFonts({ PTSans_400Regular, PTSans_700Bold, PlaywriteDEGrund_400Regular });
  const ready = loaded || !!error;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        {/* Swiping right drafts a card, so it must not also go back. */}
        <Stack.Screen name="play/[sport]" options={{ gestureEnabled: false }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
