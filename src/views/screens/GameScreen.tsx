import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { GradientBackground } from '../components/GradientBackground';
import { AppCard } from '../components/AppCard';
import { ProgressBar } from '../components/ProgressBar';
import { PuzzleBoard } from '../components/PuzzleBoard';
import { PieceTray } from '../components/PieceTray';
import { PauseModal } from '../components/PauseModal';
import { CompleteModal } from '../components/CompleteModal';
import { ConfettiAnimation } from '../components/ConfettiAnimation';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useGameViewModel } from '../../viewmodels/useGameViewModel';
import { formatTimeClock } from '../../utils/formatters';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Game'>;
type GameRoute = RouteProp<RootStackParamList, 'Game'>;

export default function GameScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<GameRoute>();
  const { gameId, resume = false } = route.params;

  const vm = useGameViewModel(gameId, resume);

  if (vm.isLoading || !vm.game) {
    return (
      <GradientBackground>
        <LoadingSpinner text="Generowanie puzzli..." />
      </GradientBackground>
    );
  }

  const gridSize = vm.game.difficulty.gridSize;

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.gameName}>{vm.game.name || 'Puzzle Game'}</Text>
            <Text style={styles.gameInfo}>
              {gridSize}x{gridSize} ({vm.totalPieces} kawałków)
            </Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.timerBlock}>
              <Text style={styles.timerLabel}>Czas</Text>
              <Text style={styles.timerValue}>{formatTimeClock(vm.elapsedTime)}</Text>
              {vm.game.timeLimitSeconds && (
                <Text style={styles.timerLimit}>
                  Limit: {formatTimeClock(vm.game.timeLimitSeconds)}
                </Text>
              )}
            </View>
            <TouchableOpacity onPress={vm.pause} style={styles.pauseButton}>
              <Ionicons name="pause" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <AppCard style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Postęp</Text>
            <Text style={styles.progressValue}>
              {vm.placedPieces} / {vm.totalPieces}
            </Text>
          </View>
          <ProgressBar progress={vm.progress} />
        </AppCard>

        <AppCard>
          <Text style={styles.sectionTitle}>Plansza do układania</Text>
          <Text style={styles.sectionHint}>
            Wybierz kawałek z dołu, a następnie kliknij na puste pole aby go umieścić
          </Text>
          <PuzzleBoard
            gridSize={gridSize}
            pieces={vm.pieces}
            selectedPieceId={vm.selectedPieceId}
            onSlotPress={vm.handleBoardSlotPress}
          />
        </AppCard>

        <AppCard>
          <PieceTray
            pieces={vm.availablePieces}
            selectedPieceId={vm.selectedPieceId}
            onPiecePress={vm.selectPiece}
          />
        </AppCard>
      </ScrollView>

      <PauseModal
        visible={vm.showPauseModal}
        onResume={vm.resumeGame}
        onReset={vm.resetGame}
        onExit={() => {
          vm.saveAndExit();
          navigation.navigate('Home');
        }}
      />

      <CompleteModal
        visible={vm.showCompleteModal}
        imageUri={vm.game.image.uri}
        elapsedTime={vm.elapsedTime}
        gridSize={gridSize}
        totalPieces={vm.totalPieces}
        onNewGame={() => {
          vm.dismissComplete();
          navigation.replace('GameSettings');
        }}
        onHome={() => {
          vm.dismissComplete();
          navigation.navigate('Home');
        }}
      />

      <ConfettiAnimation active={vm.showCompleteModal} />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    paddingTop: 48,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
    gap: 4,
  },
  gameName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  gameInfo: {
    color: '#9ca3af',
    fontSize: 14,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timerBlock: {
    alignItems: 'flex-end',
  },
  timerLabel: {
    color: '#9ca3af',
    fontSize: 12,
  },
  timerValue: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  timerLimit: {
    color: '#6b7280',
    fontSize: 11,
  },
  pauseButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#6b7280',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressCard: {
    padding: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    color: '#fff',
    fontSize: 14,
  },
  progressValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  sectionHint: {
    color: '#9ca3af',
    fontSize: 13,
    marginBottom: 12,
  },
});
