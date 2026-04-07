import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, Pressable } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { GradientBackground } from '../components/GradientBackground';
import { GradientText } from '../components/GradientText';
import { EmptyState } from '../components/EmptyState';
import { useImageLibraryViewModel } from '../../viewmodels/useImageLibraryViewModel';
import { ImageLibraryEntry } from '../../db/schema';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ImageLibrary'>;

export default function ImageLibraryScreen() {
  const navigation = useNavigation<Nav>();
  const { images, deleteImage, refresh } = useImageLibraryViewModel();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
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
        <Image source={{ uri: item.imageUri }} style={styles.image} />
      </TouchableOpacity>
      {!item.isBundled && (
        <Pressable
          style={styles.deleteButton}
          onPress={() => deleteImage(item.id)}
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
            <Text style={styles.subtitle}>{images.length} zdjęć dostępnych</Text>
          </View>
        </View>

        <FlatList
          data={images}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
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
});
