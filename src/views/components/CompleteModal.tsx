import React from 'react';
import { Image, Modal, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppButton } from './AppButton';
import { formatTimeClock } from '../../utils/formatters';

interface CompleteModalProps {
  visible: boolean;
  imageUri: string;
  elapsedTime: number;
  gridSize: number;
  totalPieces: number;
  onNewGame: () => void;
  onHome: () => void;
}

export const CompleteModal: React.FC<CompleteModalProps> = ({
  visible,
  imageUri,
  elapsedTime,
  gridSize,
  totalPieces,
  onNewGame,
  onHome,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <MaterialCommunityIcons name="trophy" size={48} color="#eab308" />
          <Text style={styles.title}>Gratulacje!</Text>
          <Text style={styles.subtitle}>Udało ci się ułożyć puzzle!</Text>

          <View style={styles.imageWrapper}>
            <Image source={{ uri: imageUri }} style={styles.image} />
          </View>

          <Text style={styles.info}>Ukończono w czasie: {formatTimeClock(elapsedTime)}</Text>
          <Text style={styles.info}>
            {gridSize}x{gridSize} ({totalPieces} kawałków)
          </Text>

          <View style={styles.buttons}>
            <AppButton title="Nowa gra" variant="gradient" onPress={onNewGame} />
            <AppButton title="Menu główne" variant="outline" onPress={onHome} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    backgroundColor: '#1f2937',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#374151',
    padding: 24,
    alignItems: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 4,
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 14,
    marginBottom: 16,
  },
  imageWrapper: {
    width: '60%',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#a855f7',
    overflow: 'hidden',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    aspectRatio: 1,
  },
  info: {
    color: '#d1d5db',
    fontSize: 14,
    marginBottom: 4,
  },
  buttons: {
    width: '100%',
    gap: 12,
    marginTop: 20,
  },
});
