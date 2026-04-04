import React, { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import { initializeDatabase } from './src/db/client';

export default function App() {
  useEffect(() => {
    initializeDatabase();
  }, []);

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
