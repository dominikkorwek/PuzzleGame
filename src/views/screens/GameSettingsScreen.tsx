import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { PREPARED_PHOTOS } from '../../config/preparedPhotos';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { GradientBackground } from '../components/GradientBackground';
import { AppButton } from '../components/AppButton';
import { GradientText } from '../components/GradientText';
import { AppCard } from '../components/AppCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useGameSettingsViewModel } from '../../viewmodels/useGameSettingsViewModel';

type Nav = NativeStackNavigationProp<RootStackParamList, 'GameSettings'>;

const PREPARED_GRID_GAP = 10;
const PREPARED_GRID_COLS = 3;
const SCROLL_HORIZONTAL_PADDING = 16;
const CARD_PADDING = 16;
const CONTENT_MAX_WIDTH = 500;

export default function GameSettingsScreen() {
  const navigation = useNavigation<Nav>();
  const vm = useGameSettingsViewModel();
  const [showPreparedGrid, setShowPreparedGrid] = useState(false);
  const { width: windowWidth } = useWindowDimensions();

  const contentWidth = Math.min(windowWidth - SCROLL_HORIZONTAL_PADDING * 2, CONTENT_MAX_WIDTH);
  const preparedGridInnerWidth = contentWidth - CARD_PADDING * 2;
  const preparedCellWidth =
    (preparedGridInnerWidth - PREPARED_GRID_GAP * (PREPARED_GRID_COLS - 1)) / PREPARED_GRID_COLS;
  const preparedThumbSize = Math.max(40, preparedCellWidth - 16);

  const openGallery = () => {
    setShowPreparedGrid(false);
    void vm.pickImage();
  };

  const openPrepared = () => {
    if (PREPARED_PHOTOS.length === 0) {
      Toast.show({
        type: 'info',
        text1: 'Brak przygotowanych zdjęć',
        text2: 'Dodaj pliki do assets/prepared_photos i uruchom npm run prepare-photos',
      });
      return;
    }
    setShowPreparedGrid(true);
  };

  const handleStart = async () => {
    const gameId = await vm.startGame();
    if (gameId) {
      navigation.replace('Game', { gameId });
    }
  };

  if (vm.isCreating) {
    return (
      <GradientBackground>
        <LoadingSpinner text="Generowanie puzzli..." />
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView nestedScrollEnabled contentContainerStyle={styles.container}>
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <GradientText style={styles.title}>Ustawienia Gry</GradientText>
          </View>

          <AppCard>
            <View style={styles.sourceButtons}>
              <AppButton
                title="Wybierz z galerii"
                onPress={openGallery}
                variant="outline"
                size="lg"
                icon={<MaterialCommunityIcons name="image-multiple" size={22} color="#fff" />}
              />
              <AppButton
                title="Wybierz z przygotowanych zdjęć"
                onPress={openPrepared}
                variant="outline"
                size="lg"
                icon={<MaterialCommunityIcons name="folder-image" size={22} color="#fff" />}
              />
            </View>

            {showPreparedGrid && PREPARED_PHOTOS.length > 0 ? (
              <View style={styles.preparedBlock}>
                <Text style={styles.subLabel}>Nazwa pliku pod miniaturą</Text>
                <View style={[styles.preparedGrid, { width: preparedGridInnerWidth }]}>
                  {PREPARED_PHOTOS.map((photo, index) => {
                    const selected = vm.selectedPreparedId === photo.id;
                    const col = index % PREPARED_GRID_COLS;
                    return (
                      <TouchableOpacity
                        key={photo.id}
                        onPress={() => void vm.selectPreparedPhoto(photo)}
                        activeOpacity={0.85}
                        style={[
                          styles.preparedCell,
                          {
                            width: preparedCellWidth,
                            marginRight: col < PREPARED_GRID_COLS - 1 ? PREPARED_GRID_GAP : 0,
                            marginBottom: PREPARED_GRID_GAP,
                          },
                          selected && styles.preparedCellSelected,
                        ]}
                      >
                        <View
                          style={[
                            styles.preparedThumbWrap,
                            { width: preparedThumbSize, height: preparedThumbSize },
                          ]}
                        >
                          <Image
                            source={photo.source}
                            style={{ width: preparedThumbSize, height: preparedThumbSize }}
                            resizeMode="cover"
                          />
                        </View>
                        <Text style={styles.preparedLabel} numberOfLines={2}>
                          {photo.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View style={styles.imageSection}>
              {vm.imageUri ? (
                <Image source={{ uri: vm.imageUri }} style={styles.preview} />
              ) : (
                <View style={styles.placeholder}>
                  <MaterialCommunityIcons name="image-outline" size={48} color="#6b7280" />
                  <Text style={styles.placeholderText}>Użyj jednego z przycisków powyżej</Text>
                </View>
              )}
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nazwa puzzla (opcjonalnie)</Text>
              <TextInput
                style={styles.input}
                value={vm.puzzleName}
                onChangeText={vm.setPuzzleName}
                placeholder="np. Wakacje 2024, Rodzinne zdjęcie..."
                placeholderTextColor="#6b7280"
                maxLength={50}
              />
              <Text style={styles.helper}>Nadaj nazwę swoim puzzlom aby łatwiej je znaleźć później</Text>
            </View>
          </AppCard>

          <AppCard>
            <Text style={styles.cardTitle}>Opcje puzzli</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Wielkość planszy</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={vm.gridSize}
                  onValueChange={(val) => vm.setGridSize(val)}
                  style={styles.picker}
                  dropdownIconColor="#fff"
                >
                  <Picker.Item label="3x3 (9 kawałków - łatwy)" value={3} />
                  <Picker.Item label="4x4 (16 kawałków - średni)" value={4} />
                  <Picker.Item label="5x5 (25 kawałków - trudny)" value={5} />
                  <Picker.Item label="6x6 (36 kawałków - bardzo trudny)" value={6} />
                </Picker>
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Ograniczenie czasu (minuty)</Text>
              <TextInput
                style={styles.input}
                value={vm.timeLimit}
                onChangeText={vm.setTimeLimit}
                placeholder="Brak limitu"
                placeholderTextColor="#6b7280"
                keyboardType="numeric"
              />
              <Text style={styles.helper}>Zostaw puste dla braku limitu czasu</Text>
            </View>
          </AppCard>

          <AppButton
            title="Rozpocznij grę"
            onPress={handleStart}
            variant="gradient"
            size="lg"
            disabled={!vm.imageUri}
            icon={<Ionicons name="play" size={20} color="#fff" />}
          />
        </View>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    paddingTop: 48,
  },
  content: {
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    gap: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  cardTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  sourceButtons: {
    gap: 12,
    marginBottom: 16,
  },
  preparedBlock: {
    marginBottom: 16,
  },
  subLabel: {
    color: '#d1d5db',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  preparedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
  },
  preparedCell: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: 'rgba(31, 41, 55, 0.6)',
    alignItems: 'center',
    overflow: 'hidden',
  },
  preparedCellSelected: {
    borderColor: '#a855f7',
    backgroundColor: 'rgba(126, 34, 206, 0.2)',
  },
  preparedThumbWrap: {
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#1f2937',
  },
  preparedLabel: {
    marginTop: 8,
    color: '#e5e7eb',
    fontSize: 11,
    textAlign: 'center',
    width: '100%',
  },
  imageSection: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  preview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#a855f7',
  },
  placeholder: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#4b5563',
    backgroundColor: 'rgba(31, 41, 55, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#9ca3af',
    marginTop: 8,
    fontSize: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#1f2937',
    color: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
    height: 44,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  helper: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
  },
  pickerContainer: {
    backgroundColor: '#1f2937',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
    overflow: 'hidden',
  },
  picker: {
    color: '#fff',
    height: 50,
  },
});
