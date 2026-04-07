import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GridOverlay } from './GridOverlay';
import { Badge } from './Badge';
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

interface GalleryCardProps {
  game: GameWithRelations;
  onPress: () => void;
}

export const GalleryCard: React.FC<GalleryCardProps> = ({ game, onPress }) => {
  const { gridSize } = game.difficulty;
  const displayDate = game.status === 'completed' ? game.completedAt! : game.startedAt;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.imageWrapper}>
        <Image source={{ uri: game.image.uri }} style={styles.image} />
        <GridOverlay gridSize={gridSize} />
        {game.status === 'in_progress' && (
          <View style={styles.badgePosition}>
            <Badge text="W TRAKCIE" />
          </View>
        )}
        {game.status === 'time_expired' && (
          <View style={styles.badgePosition}>
            <Badge text="KONIEC CZASU" color="#ea580c" textColor="#fff" />
          </View>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {game.name || ' '}
        </Text>

        <View style={styles.row}>
          <MaterialCommunityIcons name="calendar" size={14} color="#9ca3af" />
          <Text style={styles.meta}>{formatDate(displayDate)}</Text>
        </View>

        <View style={styles.row}>
          <MaterialCommunityIcons name="clock-outline" size={14} color="#9ca3af" />
          <Text style={styles.meta}>{formatTime(game.elapsedTimeSeconds)}</Text>
        </View>

        <View style={styles.row}>
          <MaterialCommunityIcons name="grid" size={14} color="#9ca3af" />
          <Text style={styles.meta}>
            {gridSize}x{gridSize} ({gridSize * gridSize} kawałków)
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
    overflow: 'hidden',
  },
  imageWrapper: {
    aspectRatio: 1,
    width: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  badgePosition: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  content: {
    padding: 12,
    backgroundColor: '#1f2937',
    gap: 4,
  },
  name: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  meta: {
    color: '#9ca3af',
    fontSize: 13,
  },
});
