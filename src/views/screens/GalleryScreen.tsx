import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Picker } from '@react-native-picker/picker';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { GradientBackground } from '../components/GradientBackground';
import { GradientText } from '../components/GradientText';
import { AppButton } from '../components/AppButton';
import { SearchInput } from '../components/SearchInput';
import { GalleryCard } from '../components/GalleryCard';
import { GameDetailModal } from '../components/GameDetailModal';
import { EmptyState } from '../components/EmptyState';
import { useGalleryViewModel } from '../../viewmodels/useGalleryViewModel';

type RootStackParamList = {
  Home: undefined;
  GameSettings: undefined;
  Game: { gameId: number; resume?: boolean };
  Gallery: undefined;
  Statistics: undefined;
};

type Nav = NativeStackNavigationProp<RootStackParamList, 'Gallery'>;

export default function GalleryScreen() {
  const navigation = useNavigation<Nav>();
  const isFocused = useIsFocused();
  const vm = useGalleryViewModel();

  useEffect(() => {
    if (isFocused) vm.refresh();
  }, [isFocused]);

  const renderEmpty = () => {
    if (vm.searchQuery.trim()) {
      return (
        <EmptyState
          icon={<MaterialCommunityIcons name="magnify" size={48} color="#9ca3af" />}
          title="Nie znaleziono puzzli"
          subtitle="Spróbuj zmienić wyszukiwane słowa"
          actionLabel="Wyczyść wyszukiwanie"
          onAction={() => vm.setSearchQuery('')}
        />
      );
    }
    return (
      <EmptyState
        icon={<MaterialCommunityIcons name="image-multiple" size={48} color="#9ca3af" />}
        title="Brak ukończonych puzzli"
        subtitle="Rozpocznij swoją pierwszą grę!"
        actionLabel="Nowa gra"
        onAction={() => navigation.navigate('GameSettings')}
      />
    );
  };

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <View>
              <GradientText style={styles.title}>Galeria Puzzli</GradientText>
              <Text style={styles.subtitle}>
                {vm.completedCount} ukończonych, {vm.inProgressCount} w trakcie
              </Text>
            </View>
          </View>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={vm.sortBy}
              onValueChange={(value) => vm.setSortBy(value)}
              style={styles.picker}
              dropdownIconColor="#9ca3af"
            >
              <Picker.Item label="Najnowsze" value="newest" />
              <Picker.Item label="Najstarsze" value="oldest" />
              <Picker.Item label="Najtrudniejsze" value="hardest" />
            </Picker>
          </View>
        </View>

        <View style={styles.searchWrapper}>
          <SearchInput
            value={vm.searchQuery}
            onChangeText={vm.setSearchQuery}
            placeholder="Szukaj puzzli..."
          />
        </View>

        <FlatList
          data={vm.games}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.cardWrapper}>
              <GalleryCard game={item} onPress={() => vm.setSelectedGame(item)} />
            </View>
          )}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
        />

        <GameDetailModal
          game={vm.selectedGame}
          visible={vm.selectedGame !== null}
          onClose={() => vm.setSelectedGame(null)}
          onResume={() => {
            if (vm.selectedGame) {
              vm.setSelectedGame(null);
              navigation.navigate('Game', { gameId: vm.selectedGame.id, resume: true });
            }
          }}
          onDelete={() => {
            if (vm.selectedGame) vm.deleteGame(vm.selectedGame.id);
          }}
        />
      </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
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
  pickerWrapper: {
    backgroundColor: '#1f2937',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#374151',
    overflow: 'hidden',
    width: 160,
  },
  picker: {
    color: '#ffffff',
    height: 40,
  },
  searchWrapper: {
    marginBottom: 16,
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
  },
});
