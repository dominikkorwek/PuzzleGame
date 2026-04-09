import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TextInput, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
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

export default function GameSettingsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'GameSettings'>>();
  const vm = useGameSettingsViewModel();
  const { prepareImageFromRawUri } = vm;

  useEffect(() => {
    const uri = route.params?.selectedImageUri;
    if (!uri) return;
    let cancelled = false;
    (async () => {
      await prepareImageFromRawUri(uri);
      if (!cancelled) {
        navigation.setParams({ selectedImageUri: undefined });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [route.params?.selectedImageUri, navigation, prepareImageFromRawUri]);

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

  if (vm.isPreparingImage) {
    return (
      <GradientBackground>
        <LoadingSpinner text="Przygotowywanie zdjęcia..." />
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
        <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container}>
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <GradientText style={styles.title}>Ustawienia Gry</GradientText>
          </View>

          <AppCard onPress={vm.pickImage}>
            <Text style={styles.cardTitle}>Wybierz zdjęcie</Text>
            <View style={styles.imageSection}>
              {vm.imageUri ? (
                <Image
                  source={{ uri: vm.imageUri }}
                  style={styles.preview}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.placeholder}>
                  <MaterialCommunityIcons name="upload" size={48} color="#6b7280" />
                  <Text style={styles.placeholderText}>Wybierz zdjęcie</Text>
                </View>
              )}
              <AppButton
                title="Zrób zdjęcie"
                onPress={vm.takePhoto}
                variant="outline"
                size="sm"
                icon={<Ionicons name="camera" size={16} color="#fff" />}
              />
              <AppButton
                title="Wybierz z biblioteki"
                onPress={() => navigation.navigate('ImageLibrary')}
                variant="outline"
                size="sm"
                icon={<MaterialCommunityIcons name="image-multiple" size={16} color="#fff" />}
              />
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
    marginBottom: 12,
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
