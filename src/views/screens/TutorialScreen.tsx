import React from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { GradientBackground } from '../components/GradientBackground';
import { AppButton } from '../components/AppButton';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Tutorial'>;

const TUTORIAL_ASSET = require('../../../assets/tutorial.mp4');

export default function TutorialScreen() {
  const navigation = useNavigation<Nav>();

  const player = useVideoPlayer(TUTORIAL_ASSET, (p) => {
    p.loop = false;
    p.muted = false;
    p.volume = 1;
    p.audioMixingMode = 'mixWithOthers';
  });

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={styles.container}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Jak grać?</Text>
        <Text style={styles.subtitle}>
          Sterowanie na filmie albo przycisk „Odtwórz”.
        </Text>

        <View style={styles.videoCard} collapsable={false}>
          <VideoView
            player={player}
            style={styles.video}
            nativeControls
            contentFit="contain"
            fullscreenOptions={{ enable: true }}
            {...(Platform.OS === 'android' ? { surfaceType: 'textureView' as const } : {})}
          />
        </View>

        <AppButton
          title="Odtwórz"
          onPress={() => player.play()}
          variant="gradient"
          size="lg"
          icon={<Ionicons name="play" size={20} color="#fff" />}
        />

        <AppButton
          title="Wróć do menu"
          onPress={() => navigation.goBack()}
          variant="outline"
          size="lg"
          icon={<Ionicons name="arrow-back" size={20} color="#fff" />}
        />
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    paddingTop: 48,
    gap: 16,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  videoCard: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: '#374151',
  },
  video: {
    width: '100%',
    minHeight: 200,
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
  },
});
