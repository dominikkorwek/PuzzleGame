import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { GradientBackground } from '../components/GradientBackground';
import { AppButton } from '../components/AppButton';
import { GradientText } from '../components/GradientText';
import { AppCard } from '../components/AppCard';
import { useHomeViewModel } from '../../viewmodels/useHomeViewModel';
import { formatTime } from '../../utils/formatters';
import { useEffect } from 'react';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const isFocused = useIsFocused();
  const { hasSavedGame, savedGameId, stats, refresh } = useHomeViewModel();

  useEffect(() => {
    if (isFocused) refresh();
  }, [isFocused]);

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.content}>
          <View style={styles.header}>
            <LinearGradient
              colors={['#a855f7', '#ec4899']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconBox}
            >
              <MaterialCommunityIcons name="image" size={40} color="#fff" />
            </LinearGradient>
            <GradientText style={styles.title}>Puzzle Game</GradientText>
            <Text style={styles.subtitle}>Układaj puzzle ze swoich zdjęć!</Text>
          </View>

          <View style={styles.buttons}>
            <AppButton
              title="Nowa gra"
              onPress={() => navigation.navigate('GameSettings')}
              variant="gradient"
              size="lg"
              icon={<Ionicons name="play" size={20} color="#fff" />}
            />

            {hasSavedGame && savedGameId && (
              <AppButton
                title="Wznów ostatnią grę"
                onPress={() => navigation.navigate('Game', { gameId: savedGameId })}
                variant="outline"
                size="lg"
                icon={<MaterialCommunityIcons name="restart" size={20} color="#fff" />}
              />
            )}

            <AppButton
              title="Galeria puzzli"
              onPress={() => navigation.navigate('Gallery')}
              variant="outline"
              size="lg"
              icon={<MaterialCommunityIcons name="image-multiple" size={20} color="#fff" />}
            />

            <AppButton
              title="Jak grać? (film)"
              onPress={() => navigation.navigate('Tutorial')}
              variant="outline"
              size="lg"
              icon={<MaterialCommunityIcons name="play-circle-outline" size={22} color="#fff" />}
            />
          </View>

          <AppCard>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="trophy" size={20} color="#eab308" />
              <Text style={styles.cardTitle}>Statystyki</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Ukończone gry:</Text>
              <Text style={styles.statValue}>{stats.totalCompleted}</Text>
            </View>
            {stats.totalCompleted > 0 && (
              <>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Łączny czas:</Text>
                  <Text style={styles.statValue}>{formatTime(stats.totalTime)}</Text>
                </View>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Średni czas:</Text>
                  <Text style={styles.statValue}>
                    {formatTime(Math.floor(stats.totalTime / stats.totalCompleted))}
                  </Text>
                </View>
              </>
            )}
            <View style={styles.statsButton}>
              <AppButton
                title="Zobacz szczegółowe statystyki"
                onPress={() => navigation.navigate('Statistics')}
                variant="outline"
                size="sm"
                icon={<MaterialCommunityIcons name="chart-bar" size={16} color="#fff" />}
              />
            </View>
          </AppCard>
        </View>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  content: {
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
    gap: 24,
  },
  header: {
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 80,
    height: 80,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 16,
  },
  buttons: {
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  statLabel: {
    color: '#9ca3af',
    fontSize: 15,
  },
  statValue: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  statsButton: {
    marginTop: 16,
  },
});
