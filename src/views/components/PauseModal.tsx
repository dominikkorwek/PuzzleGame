import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { AppToast } from './AppToast';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppButton } from './AppButton';

interface PauseModalProps {
  visible: boolean;
  timeExpired?: boolean;
  onResume: () => void;
  onReset: () => void;
  onExit: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  visible,
  timeExpired = false,
  onResume,
  onReset,
  onExit,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{timeExpired ? 'Koniec czasu' : 'Pauza'}</Text>
          <Text style={styles.subtitle}>
            {timeExpired
              ? 'Przekroczyłeś limit czasu. Możesz zacząć ponownie od czystej planszy lub wrócić do menu.'
              : 'Wybierz jedną z opcji aby kontynuować'}
          </Text>

          <View style={styles.buttons}>
            {!timeExpired && (
              <AppButton
                title="Wznów grę"
                variant="gradient"
                icon={<Ionicons name="play" size={20} color="#fff" />}
                onPress={onResume}
              />
            )}
            <AppButton
              title={timeExpired ? 'Zacznij ponownie' : 'Reset gry'}
              variant="outline"
              icon={<MaterialCommunityIcons name="restart" size={20} color="#fff" />}
              onPress={onReset}
            />
            <AppButton
              title="Powrót do menu"
              variant="outline"
              icon={<Ionicons name="home" size={20} color="#fff" />}
              onPress={onExit}
            />
          </View>
        </View>
      </View>
      <AppToast />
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
    marginBottom: 8,
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  buttons: {
    width: '100%',
    gap: 12,
  },
});
