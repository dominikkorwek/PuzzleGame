import React, { useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { AppToast } from './src/views/components/AppToast';
import AppNavigator from './src/navigation/AppNavigator';
import { initializeDatabase, syncBundledPreparedPhotos } from './src/db/client';
import { GradientBackground } from './src/views/components/GradientBackground';
import { LoadingSpinner } from './src/views/components/LoadingSpinner';

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const init = initializeDatabase();
    init
      .catch((e) => {
        console.error('DB init failed:', e);
      })
      .finally(() => {
        if (!cancelled) setDbReady(true);
      });
    // Zdjęcia startowe synchronizujemy w tle, po migracji bazy — nie blokują ekranu.
    init
      .then(() => syncBundledPreparedPhotos())
      .catch((e) => {
        console.error('bundled photos sync failed:', e);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const player = useAudioPlayer(require('./assets/calm-music.wav'));

  useEffect(() => {
    (async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: false,
        });
      } catch (e) {
        console.warn('setAudioModeAsync:', e);
      }
    })();
  }, []);

  useEffect(() => {
    player.loop = true;
    player.volume = 0.45;
    player.play();
  }, [player]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        player.play();
      } else {
        player.pause();
      }
    });
    return () => sub.remove();
  }, [player]);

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
      <AppToast />
    </SafeAreaProvider>
  );
}
