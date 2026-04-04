import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { PuzzleImageRepository } from '../repositories/PuzzleImageRepository';
import { GameRepository } from '../repositories/GameRepository';
import { PuzzlePieceRepository } from '../repositories/PuzzlePieceRepository';
import { DifficultyLevelRepository } from '../repositories/DifficultyLevelRepository';
import { generatePuzzlePieces } from '../utils/puzzleGenerator';
import { persistPuzzleSourceImage } from '../utils/persistPuzzleSourceImage';
import { resolveBundledImageUri } from '../utils/resolveBundledImageUri';
import { PreparedPhoto } from '../config/preparedPhotos';

export function useGameSettingsViewModel() {
  const [imageUri, setImageUri] = useState<string>('');
  /** `null` = wybrano z galerii lub nic; inaczej id gotowego presetu */
  const [selectedPreparedId, setSelectedPreparedId] = useState<string | null>(null);
  const [gridSize, setGridSize] = useState(3);
  const [timeLimit, setTimeLimit] = useState('');
  const [puzzleName, setPuzzleName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedPreparedId(null);
      setImageUri(result.assets[0].uri);
    }
  };

  const selectPreparedPhoto = async (photo: PreparedPhoto) => {
    try {
      const uri = await resolveBundledImageUri(photo.source);
      setSelectedPreparedId(photo.id);
      setImageUri(uri);
    } catch {
      Toast.show({ type: 'error', text1: 'Nie udało się wczytać gotowego zdjęcia' });
    }
  };

  const startGame = async (): Promise<number | null> => {
    if (!imageUri) {
      Toast.show({ type: 'error', text1: 'Proszę wybrać zdjęcie' });
      return null;
    }

    setIsCreating(true);
    let puzzleImageId: number | null = null;
    let gameId: number | null = null;
    try {
      const storedUri = await persistPuzzleSourceImage(imageUri);

      const difficulty = DifficultyLevelRepository.getByGridSize(gridSize);
      if (!difficulty) {
        Toast.show({ type: 'error', text1: 'Nieprawidłowy poziom trudności' });
        return null;
      }

      const puzzleImage = PuzzleImageRepository.create({
        uri: storedUri,
        name: puzzleName.trim() || null,
        createdAt: Date.now(),
      });
      puzzleImageId = puzzleImage.id;

      const timeLimitSeconds = timeLimit ? parseInt(timeLimit, 10) * 60 : null;

      const game = GameRepository.create({
        imageId: puzzleImage.id,
        difficultyId: difficulty.id,
        name: puzzleName.trim() || null,
        timeLimitSeconds,
        status: 'in_progress',
        startedAt: Date.now(),
        elapsedTimeSeconds: 0,
      });
      gameId = game.id;

      const pieces = await generatePuzzlePieces(storedUri, gridSize);

      PuzzlePieceRepository.createBatch(
        pieces.map((p) => ({
          gameId: game.id,
          correctPosition: p.correctPosition,
          currentPosition: null,
          gridX: p.gridX,
          gridY: p.gridY,
          imageUri: p.imageUri,
        }))
      );

      return game.id;
    } catch (error) {
      if (gameId !== null) GameRepository.deleteGame(gameId);
      if (puzzleImageId !== null) PuzzleImageRepository.deleteById(puzzleImageId);
      console.error('startGame failed', error);
      Toast.show({ type: 'error', text1: 'Nie udało się utworzyć gry' });
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  return {
    imageUri,
    selectedPreparedId,
    gridSize,
    setGridSize,
    timeLimit,
    setTimeLimit,
    puzzleName,
    setPuzzleName,
    pickImage,
    selectPreparedPhoto,
    startGame,
    isCreating,
  };
}
