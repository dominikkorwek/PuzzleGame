import React, { useState, useEffect } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppToast } from './AppToast';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { AppButton } from './AppButton';
import { Badge } from './Badge';
import { GridOverlay } from './GridOverlay';
import { formatDate, formatTime, formatTimeMinutes } from '../../utils/formatters';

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
  /** Po przekroczeniu limitu — reset sesji i wejście do gry */
  onRestartSession: () => void;
  onDelete: () => void;
  onRename: (id: number, newName: string) => void;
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
  onRestartSession,
  onDelete,
  onRename,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    if (!visible) setIsEditing(false);
  }, [visible]);

  if (!game) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View />
      </Modal>
    );
  }

  const { gridSize } = game.difficulty;
  const isInProgress = game.status === 'in_progress';
  const isTimeExpired = game.status === 'time_expired';
  const placedPieces = game.pieces.filter(p => p.currentPosition !== null).length;
  const totalPieces = game.pieces.length;

  const startEditing = () => {
    setEditName(game.name || '');
    setIsEditing(true);
  };

  const confirmEdit = () => {
    onRename(game.id, editName);
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setIsEditing(false);
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior="padding"
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          {!isEditing && (
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={22} color="#9ca3af" />
            </TouchableOpacity>
          )}
          <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled>
            <View style={styles.header}>
              <View style={styles.headerRow}>
                {isEditing ? (
                  <View style={styles.editRow}>
                    <TextInput
                      style={styles.editInput}
                      value={editName}
                      onChangeText={setEditName}
                      placeholder="Nazwa puzzla..."
                      placeholderTextColor="#6b7280"
                      autoFocus
                      maxLength={50}
                    />
                    <TouchableOpacity onPress={confirmEdit} style={styles.editButton}>
                      <Ionicons name="checkmark" size={20} color="#22c55e" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={cancelEdit} style={styles.editButton}>
                      <Ionicons name="close" size={20} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <Text style={styles.title} numberOfLines={1}>
                      {game.name || 'Puzzle'}
                    </Text>
                    <TouchableOpacity onPress={startEditing} style={styles.editButton}>
                      <MaterialCommunityIcons name="pencil" size={18} color="#9ca3af" />
                    </TouchableOpacity>
                    {isInProgress && <Badge text="W TRAKCIE" />}
                    {isTimeExpired && (
                      <Badge text="KONIEC CZASU" color="#ea580c" textColor="#fff" />
                    )}
                  </>
                )}
              </View>
              <Text style={styles.description}>
                {isInProgress
                  ? 'Gra w trakcie - kontynuuj aby ukończyć'
                  : isTimeExpired
                    ? 'Limit czasu został przekroczony — możesz zacząć tę samą układankę od nowa'
                    : 'Informacje o ukończonym puzzle'}
              </Text>
            </View>

            <View style={styles.imageWrapper}>
              <Image source={{ uri: game.image.uri }} style={styles.image} />
              <GridOverlay gridSize={gridSize} />
            </View>

            <View style={styles.metaGrid}>
              {isInProgress || isTimeExpired ? (
                <>
                  <MetaItem label="Data rozpoczęcia" value={formatDate(game.startedAt)} />
                  <MetaItem label="Dotychczasowy czas" value={formatTime(game.elapsedTimeSeconds)} />
                  <MetaItem label="Wymiary" value={`${gridSize}x${gridSize}`} />
                  <MetaItem label="Postęp" value={`${placedPieces}/${totalPieces} kawałków`} />
                  {game.timeLimitSeconds != null && (
                    <MetaItem
                      label="Limit czasu"
                      value={formatTimeMinutes(game.timeLimitSeconds)}
                    />
                  )}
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
              {isTimeExpired && (
                <View style={styles.buttonItem}>
                  <AppButton
                    title="Zacznij ponownie"
                    onPress={onRestartSession}
                    variant="gradient"
                    icon={<Ionicons name="refresh" size={18} color="#fff" />}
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
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      <AppToast />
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
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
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
  editRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    backgroundColor: '#111827',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#a855f7',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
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
