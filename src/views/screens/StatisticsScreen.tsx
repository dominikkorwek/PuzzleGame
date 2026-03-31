import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { GradientBackground } from '../components/GradientBackground';
import { GradientText } from '../components/GradientText';
import { AppCard } from '../components/AppCard';
import { StatCard } from '../components/StatCard';
import { EmptyState } from '../components/EmptyState';
import { useStatisticsViewModel } from '../../viewmodels/useStatisticsViewModel';
import { formatTime, formatTimeClock, formatDate, formatDifficulty } from '../../utils/formatters';

export default function StatisticsScreen() {
  const navigation = useNavigation();
  const stats = useStatisticsViewModel();

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <GradientText style={styles.title}>Szczegółowe statystyki</GradientText>
          <Text style={styles.subtitle}>Twoje osiągnięcia w liczbach</Text>
        </View>

        {stats.totalGames === 0 ? (
          <EmptyState
            icon={<Ionicons name="trophy" size={48} color="#9ca3af" />}
            title="Nie masz jeszcze żadnych ukończonych gier."
            subtitle="Ukończ swoją pierwszą grę, aby zobaczyć statystyki!"
          />
        ) : (
          <View style={styles.cards}>
            {/* Summary */}
            <AppCard>
              <View style={styles.cardHeader}>
                <Ionicons name="trophy" size={20} color="#eab308" />
                <Text style={styles.cardTitle}>Podsumowanie</Text>
              </View>
              <View style={styles.summaryCenter}>
                <Text style={styles.bigNumber}>{stats.totalGames}</Text>
                <Text style={styles.bigLabel}>Ukończone gry</Text>
              </View>
            </AppCard>

            {/* Time */}
            <AppCard>
              <View style={styles.cardHeader}>
                <Ionicons name="time" size={20} color="#3b82f6" />
                <Text style={styles.cardTitle}>Czas ukończenia</Text>
              </View>
              <View style={styles.statRow}>
                <View style={styles.statItem}>
                  <StatCard
                    label="Minimalny"
                    value={stats.minTime !== null ? formatTime(stats.minTime) : '-'}
                    valueColor="#22c55e"
                  />
                </View>
                <View style={styles.statItem}>
                  <StatCard
                    label="Średni"
                    value={stats.avgTime !== null ? formatTime(stats.avgTime) : '-'}
                    valueColor="#60a5fa"
                  />
                </View>
                <View style={styles.statItem}>
                  <StatCard
                    label="Maksymalny"
                    value={stats.maxTime !== null ? formatTime(stats.maxTime) : '-'}
                    valueColor="#f97316"
                  />
                </View>
              </View>
            </AppCard>

            {/* Difficulty */}
            <AppCard>
              <View style={styles.cardHeader}>
                <MaterialCommunityIcons name="grid" size={20} color="#a855f7" />
                <Text style={styles.cardTitle}>Poziom trudności</Text>
              </View>
              <View style={styles.statRow}>
                <View style={styles.statItem}>
                  <StatCard
                    label="Minimalny"
                    value={stats.minDifficulty !== null ? `${stats.minDifficulty}x${stats.minDifficulty}` : '-'}
                    valueColor="#22c55e"
                  />
                  {stats.minDifficulty !== null && (
                    <Text style={styles.pieceCount}>
                      {stats.minDifficulty * stats.minDifficulty} elementów
                    </Text>
                  )}
                </View>
                <View style={styles.statItem}>
                  <StatCard
                    label="Najczęstszy"
                    value={stats.mostCommonDifficulty !== null ? `${stats.mostCommonDifficulty}x${stats.mostCommonDifficulty}` : '-'}
                    valueColor="#60a5fa"
                  />
                  {stats.mostCommonDifficulty !== null && (
                    <Text style={styles.pieceCount}>
                      {stats.mostCommonDifficulty * stats.mostCommonDifficulty} elementów
                    </Text>
                  )}
                </View>
                <View style={styles.statItem}>
                  <StatCard
                    label="Maksymalny"
                    value={stats.maxDifficulty !== null ? `${stats.maxDifficulty}x${stats.maxDifficulty}` : '-'}
                    valueColor="#f97316"
                  />
                  {stats.maxDifficulty !== null && (
                    <Text style={styles.pieceCount}>
                      {stats.maxDifficulty * stats.maxDifficulty} elementów
                    </Text>
                  )}
                </View>
              </View>
            </AppCard>

            {/* Fastest Hardest */}
            {stats.fastestHardest && (
              <AppCard>
                <View style={styles.cardHeader}>
                  <MaterialCommunityIcons name="lightning-bolt" size={20} color="#eab308" />
                  <Text style={styles.cardTitle}>Najszybciej ukończona najtrudniejsza gra</Text>
                </View>
                <View style={styles.imageWrapper}>
                  <Image
                    source={{ uri: stats.fastestHardest.image.uri }}
                    style={[styles.gameImage, styles.yellowBorder]}
                    resizeMode="contain"
                  />
                </View>
                {stats.fastestHardest.name && (
                  <Text style={styles.gameName}>{stats.fastestHardest.name}</Text>
                )}
                <View style={styles.detailRow}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Trudność</Text>
                    <Text style={[styles.detailValue, { color: '#f97316' }]}>
                      {stats.fastestHardest.difficulty.gridSize}x{stats.fastestHardest.difficulty.gridSize}
                    </Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Czas</Text>
                    <Text style={[styles.detailValue, { color: '#22c55e' }]}>
                      {formatTime(stats.fastestHardest.elapsedTimeSeconds)}
                    </Text>
                  </View>
                </View>
                {stats.fastestHardest.completedAt && (
                  <Text style={styles.completedDate}>
                    Ukończono {formatDate(stats.fastestHardest.completedAt)}
                  </Text>
                )}
              </AppCard>
            )}

            {/* Slowest Easiest */}
            {stats.slowestEasiest && (
              <AppCard>
                <View style={styles.cardHeader}>
                  <MaterialCommunityIcons name="tortoise" size={20} color="#3b82f6" />
                  <Text style={styles.cardTitle}>Najwolniej ukończona najłatwiejsza gra</Text>
                </View>
                <View style={styles.imageWrapper}>
                  <Image
                    source={{ uri: stats.slowestEasiest.image.uri }}
                    style={[styles.gameImage, styles.blueBorder]}
                    resizeMode="contain"
                  />
                </View>
                {stats.slowestEasiest.name && (
                  <Text style={styles.gameName}>{stats.slowestEasiest.name}</Text>
                )}
                <View style={styles.detailRow}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Trudność</Text>
                    <Text style={[styles.detailValue, { color: '#f97316' }]}>
                      {stats.slowestEasiest.difficulty.gridSize}x{stats.slowestEasiest.difficulty.gridSize}
                    </Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Czas</Text>
                    <Text style={[styles.detailValue, { color: '#22c55e' }]}>
                      {formatTime(stats.slowestEasiest.elapsedTimeSeconds)}
                    </Text>
                  </View>
                </View>
                {stats.slowestEasiest.completedAt && (
                  <Text style={styles.completedDate}>
                    Ukończono {formatDate(stats.slowestEasiest.completedAt)}
                  </Text>
                )}
              </AppCard>
            )}
          </View>
        )}
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    paddingTop: 48,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 14,
    marginTop: 4,
  },
  cards: {
    gap: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  cardTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    flexShrink: 1,
  },
  summaryCenter: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  bigNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#c084fc',
  },
  bigLabel: {
    color: '#9ca3af',
    fontSize: 16,
    marginTop: 4,
  },
  statRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statItem: {
    flex: 1,
  },
  pieceCount: {
    color: '#6b7280',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  imageWrapper: {
    marginBottom: 12,
    alignItems: 'center',
  },
  gameImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    maxHeight: 250,
    borderRadius: 8,
    borderWidth: 2,
  },
  yellowBorder: {
    borderColor: '#eab308',
  },
  blueBorder: {
    borderColor: '#3b82f6',
  },
  gameName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  detailItem: {
    flex: 1,
    backgroundColor: 'rgba(31, 41, 55, 0.5)',
    borderRadius: 8,
    padding: 12,
  },
  detailLabel: {
    color: '#9ca3af',
    fontSize: 13,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  completedDate: {
    color: '#6b7280',
    fontSize: 13,
    textAlign: 'center',
  },
});
