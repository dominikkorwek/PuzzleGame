import React from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { AppButton } from './AppButton';
import { Badge } from './Badge';
import { GridOverlay } from './GridOverlay';
import { formatDate, formatTime } from '../../utils/formatters';

type GameWithRelations = {
  id: number;
  imageId: number;
  difficultyId: number;
  name: string | null;
  timeLimitSeconds: number | null;
  status: string;
  startedAt: number;
  completedAt: number | null;
  elapsedTimeSeconds: number;
  image: { id: number; uri: string; name: string | null; createdAt: number };
  difficulty: { id: number; gridSize: number; label: string; pieceCount: number };
  pieces: Array<{
    id: number;
    currentPosition: number | null;
    correctPosition: number;
    gameId: number;
    gridX: number;
    gridY: number;
    imageUri: string;
  }>;
};

interface GameDetailModalProps {
  game: GameWithRelations | null;
  visible: boolean;
  onClose: () => void;
  onResume: () => void;
  onDelete: () => void;
}

const MetaItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.metaItem}>
    <Text style={styles.metaLabel}>{label}</Text>
    <Text style={styles.metaValue}>{value}</Text>
  </View>
);

export const GameDetailModal: React.FC<GameDetailModalProps> = ({
  game,
  visible,
  onClose,
  onResume,
  onDelete,
}) => {
  if (!game) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View />
      </Modal>
    );
  }

  const { gridSize } = game.difficulty;
  const isInProgress = game.status === 'in_progress';
  const placedPieces = game.pieces.filter(p => p.currentPosition !== null).length;
  const totalPieces = game.pieces.length;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        style={styles.overlay}
      >
        <TouchableOpacity activeOpacity={1} style={styles.card}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <View style={styles.headerRow}>
                <Text style={styles.title} numberOfLines={1}>
                  {game.name || 'Puzzle'}
                </Text>
                {isInProgress && <Badge text="W TRAKCIE" />}
              </View>
              <Text style={styles.description}>
                {isInProgress
                  ? 'Gra w trakcie - kontynuuj aby ukończyć'
                  : 'Informacje o ukończonym puzzle'}
              </Text>
            </View>

            <View style={styles.imageWrapper}>
              <Image source={{ uri: game.image.uri }} style={styles.image} />
              <GridOverlay gridSize={gridSize} />
            </View>

            <View style={styles.metaGrid}>
              {isInProgress ? (
                <>
                  <MetaItem label="Data rozpoczęcia" value={formatDate(game.startedAt)} />
                  <MetaItem label="Dotychczasowy czas" value={formatTime(game.elapsedTimeSeconds)} />
                  <MetaItem label="Wymiary" value={`${gridSize}x${gridSize}`} />
                  <MetaItem label="Postęp" value={`${placedPieces}/${totalPieces} kawałków`} />
                </>
              ) : (
                <>
                  <MetaItem label="Data ukończenia" value={formatDate(game.completedAt!)} />
                  <MetaItem label="Czas rozwiązania" value={formatTime(game.elapsedTimeSeconds)} />
                  <MetaItem label="Wymiary" value={`${gridSize}x${gridSize}`} />
                  <MetaItem label="Liczba kawałków" value={`${totalPieces}`} />
                </>
              )}
            </View>

            <View style={styles.buttons}>
              {isInProgress && (
                <View style={styles.buttonItem}>
                  <AppButton
                    title="Wznów grę"
                    onPress={onResume}
                    variant="gradient"
                    icon={<Ionicons name="play" size={18} color="#fff" />}
                  />
                </View>
              )}
              <View style={styles.buttonItem}>
                <AppButton
                  title="Usuń"
                  onPress={onDelete}
                  variant="destructive"
                  icon={<MaterialCommunityIcons name="delete" size={18} color="#fff" />}
                />
              </View>
              <View style={styles.buttonItem}>
                <AppButton title="Zamknij" onPress={onClose} variant="outline" />
              </View>
            </View>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    maxWidth: 500,
    width: '100%',
    padding: 20,
    maxHeight: '90%',
  },
  header: {
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    flexShrink: 1,
  },
  description: {
    color: '#9ca3af',
    fontSize: 14,
  },
  imageWrapper: {
    aspectRatio: 1,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#a855f7',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  metaItem: {
    width: '47%',
    backgroundColor: '#111827',
    borderRadius: 8,
    padding: 12,
  },
  metaLabel: {
    color: '#9ca3af',
    fontSize: 12,
    marginBottom: 4,
  },
  metaValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  buttons: {
    gap: 10,
  },
  buttonItem: {
    width: '100%',
  },
});
