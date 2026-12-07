import { useState, useCallback, useRef, useEffect } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import Toast from 'react-native-toast-message';
import { PuzzleImageRepository } from '../repositories/PuzzleImageRepository';
import { GameRepository } from '../repositories/GameRepository';
import { PuzzlePieceRepository } from '../repositories/PuzzlePieceRepository';
import { DifficultyLevelRepository } from '../repositories/DifficultyLevelRepository';
import { ImageLibraryRepository } from '../repositories/ImageLibraryRepository';
import { generatePuzzlePieces } from '../utils/puzzleGenerator';
import { copyNormalizedSourceForGame } from '../utils/persistPuzzleSourceImage';
import { normalizePuzzleSourceImage } from '../utils/normalizePuzzleSourceImage';

export function useGameSettingsViewModel() {
  const [imageUri, setImageUri] = useState<string>('');
  const [gridSize, setGridSize] = useState(3);
  const [timeLimit, setTimeLimit] = useState('');
  const [puzzleName, setPuzzleName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isPreparingImage, setIsPreparingImage] = useState(false);

  const imageUriRef = useRef(imageUri);
  imageUriRef.current = imageUri;

  useEffect(() => {
    return () => {
      const uri = imageUriRef.current;
      if (uri) {
        try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* ignore */ }
      }
    };
  }, []);

  const prepareImageFromRawUri = useCallback(async (rawUri: string) => {
    setIsPreparingImage(true);
    try {
      const normalized = await normalizePuzzleSourceImage(rawUri);
      if (imageUri) {
        try { const f = new File(imageUri); if (f.exists) f.delete(); } catch { /* ignore */ }
      }
      setImageUri(normalized);
    } catch (e) {
      console.error('normalizePuzzleSourceImage', e);
      Toast.show({ type: 'error', text1: 'Nie udało się przygotować zdjęcia' });
    } finally {
      setIsPreparingImage(false);
    }
  }, [imageUri]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Brak dostępu do galerii' });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled && result.assets[0]) {
      await prepareImageFromRawUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Toast.show({ type: 'error', text1: 'Brak dostępu do kamery' });
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled && result.assets[0]) {
      await prepareImageFromRawUri(result.assets[0].uri);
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
    let storedUri: string | null = null;
    let libraryImageId: number | null = null;
    try {
      storedUri = await copyNormalizedSourceForGame(imageUri);
      try { const f = new File(imageUri); if (f.exists) f.delete(); } catch { /* ignore */ }
      setImageUri('');

      const difficulty = DifficultyLevelRepository.getByGridSize(gridSize);
      if (!difficulty) {
        try { const f = new File(storedUri); if (f.exists) f.delete(); } catch { /* ignore */ }
        Toast.show({ type: 'error', text1: 'Nieprawidłowy poziom trudności' });
        return null;
      }

      libraryImageId = ImageLibraryRepository.insert(storedUri, Date.now());

      const puzzleImage = PuzzleImageRepository.create({
        libraryImageId,
        uri: storedUri,
        name: puzzleName.trim() || null,
        createdAt: Date.now(),
      });
      puzzleImageId = puzzleImage.id;

      const trimmed = timeLimit.trim();
      const minutes = trimmed === '' ? NaN : parseInt(trimmed, 10);
      const timeLimitSeconds =
        trimmed !== '' && Number.isFinite(minutes) && minutes > 0 ? minutes * 60 : null;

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
      // Wpis w bibliotece wskazywałby na plik, który zaraz skasujemy — usuń go razem z plikiem.
      if (libraryImageId !== null) ImageLibraryRepository.deleteById(libraryImageId);
      if (storedUri) {
        try { const f = new File(storedUri); if (f.exists) f.delete(); } catch { /* ignore */ }
      }
      console.error('startGame failed', error);
      Toast.show({ type: 'error', text1: 'Nie udało się utworzyć gry' });
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  const handleSetTimeLimit = useCallback((text: string) => {
    setTimeLimit(text.replace(/[^0-9]/g, ''));
  }, []);

  return {
    imageUri,
    setImageUri,
    gridSize,
    setGridSize,
    timeLimit,
    setTimeLimit: handleSetTimeLimit,
    puzzleName,
    setPuzzleName,
    pickImage,
    takePhoto,
    prepareImageFromRawUri,
    startGame,
    isCreating,
    isPreparingImage,
  };
}
