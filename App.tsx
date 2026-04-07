import React, { useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import { initializeDatabase, syncBundledPreparedPhotos } from './src/db/client';
import { GradientBackground } from './src/views/components/GradientBackground';
import { LoadingSpinner } from './src/views/components/LoadingSpinner';

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    initializeDatabase()
      .then(() => {
        if (!cancelled) setDbReady(true);
      })
      .catch((e) => {
        console.error('DB init failed:', e);
        if (!cancelled) setDbReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!dbReady) return;
    syncBundledPreparedPhotos().catch((e) => console.error('syncBundledPreparedPhotos:', e));
  }, [dbReady]);

  useEffect(() => {
    let active = true;
    const soundRef: { current: Audio.Sound | null } = { current: null };

    (async () => {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          interruptionModeIOS: InterruptionModeIOS.MixWithOthers,
          interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
          shouldDuckAndroid: true,
        });
        const { sound } = await Audio.Sound.createAsync(
          require('./assets/music.wav'),
          { isLooping: true, shouldPlay: true, volume: 0.45 }
        );
        if (!active) {
          await sound.unloadAsync();
          return;
        }
        soundRef.current = sound;
      } catch (e) {
        console.warn('Muzyka w tle:', e);
      }
    })();

    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      const s = soundRef.current;
      if (!s) return;
      if (state === 'active') {
        s.playAsync().catch(() => {});
      } else {
        s.pauseAsync().catch(() => {});
      }
    });

    return () => {
      active = false;
      sub.remove();
      soundRef.current?.unloadAsync().catch(() => {});
      soundRef.current = null;
    };
  }, []);

  if (!dbReady) {
    return (
      <SafeAreaProvider>
        <GradientBackground>
          <LoadingSpinner />
        </GradientBackground>
        <StatusBar style="light" />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
      <StatusBar style="light" />
      <Toast />
    </SafeAreaProvider>
  );
}
