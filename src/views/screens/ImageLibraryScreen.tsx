import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, Pressable, Modal } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { GradientBackground } from '../components/GradientBackground';
import { GradientText } from '../components/GradientText';
import { AppButton } from '../components/AppButton';
import { AppToast } from '../components/AppToast';
import { EmptyState } from '../components/EmptyState';
import { useImageLibraryViewModel } from '../../viewmodels/useImageLibraryViewModel';
import { ImageLibraryEntry } from '../../db/schema';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ImageLibrary'>;

export default function ImageLibraryScreen() {
  const navigation = useNavigation<Nav>();
  const vm = useImageLibraryViewModel();

  useFocusEffect(
    useCallback(() => {
      vm.refresh();
    }, [vm.refresh])
  );

  const handleSelect = (item: ImageLibraryEntry) => {
    navigation.navigate('GameSettings', { selectedImageUri: item.imageUri });
  };

  const renderItem = ({ item }: { item: ImageLibraryEntry }) => (
    <View style={styles.cardWrapper}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => handleSelect(item)}
        style={styles.card}
      >
        <Image source={{ uri: item.thumbnailUri ?? item.imageUri }} style={styles.image} />
      </TouchableOpacity>
      {!item.isBundled && (
        <Pressable
          style={styles.deleteButton}
          onPress={() => vm.requestDelete(item.id)}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="delete" size={18} color="#fff" />
        </Pressable>
      )}
    </View>
  );

  const renderEmpty = () => (
    <EmptyState
      icon={<MaterialCommunityIcons name="image-multiple" size={48} color="#9ca3af" />}
      title="Brak zdjęć"
      subtitle="Biblioteka jest pusta"
    />
  );

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View>
            <GradientText style={styles.title}>Biblioteka zdjęć</GradientText>
            <Text style={styles.subtitle}>{vm.images.length} zdjęć dostępnych</Text>
          </View>
        </View>

        <FlatList
          data={vm.images}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
        />
      </View>

      <Modal visible={vm.pendingDelete !== null} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={vm.cancelDelete}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {vm.pendingDelete?.gameCount
                ? 'Usunąć zdjęcie i powiązane gry?'
                : 'Usunąć to zdjęcie?'}
            </Text>
            <Text style={styles.modalMessage}>
              {vm.pendingDelete?.gameCount
                ? `To zdjęcie jest używane przez ${vm.pendingDelete.gameCount} ${vm.pendingDelete.gameCount === 1 ? 'grę' : 'gier'}. Usunięcie spowoduje również usunięcie tych gier.`
                : 'Tej operacji nie można cofnąć.'}
            </Text>
            <View style={styles.modalButtons}>
              <View style={{ flex: 1 }}>
                <AppButton title="Anuluj" onPress={vm.cancelDelete} variant="outline" />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton title="Usuń" onPress={vm.confirmDelete} variant="destructive" />
              </View>
            </View>
          </View>
        </Pressable>
        <AppToast />
      </Modal>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 48,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 13,
    marginTop: 2,
  },
  listContent: {
    paddingBottom: 24,
    flexGrow: 1,
  },
  row: {
    gap: 12,
    marginBottom: 12,
  },
  cardWrapper: {
    flex: 1,
    position: 'relative',
  },
  card: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
  },
  deleteButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#dc2626',
    borderRadius: 14,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 24,
    maxWidth: 400,
    width: '100%',
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  modalMessage: {
    color: '#9ca3af',
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
});
