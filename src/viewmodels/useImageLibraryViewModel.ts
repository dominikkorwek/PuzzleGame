import { useState, useEffect, useCallback } from 'react';
import Toast from 'react-native-toast-message';
import { ImageLibraryRepository } from '../repositories/ImageLibraryRepository';
import { ImageLibraryEntry } from '../db/schema';

export function useImageLibraryViewModel() {
  const [images, setImages] = useState<ImageLibraryEntry[]>([]);
  const [pendingDelete, setPendingDelete] = useState<{ id: number; gameCount: number } | null>(null);

  const refresh = useCallback(() => {
    setImages(ImageLibraryRepository.getAll());
  }, []);

  useEffect(() => {
    refresh();
  }, []);

  const requestDelete = useCallback((id: number) => {
    const gameCount = ImageLibraryRepository.getReferencingGameCount(id);
    setPendingDelete({ id, gameCount });
  }, []);

  const confirmDelete = useCallback(() => {
    if (!pendingDelete) return;
    ImageLibraryRepository.deleteWithCascade(pendingDelete.id);
    setPendingDelete(null);
    refresh();
    Toast.show({ type: 'success', text1: 'Zdjęcie zostało usunięte' });
  }, [pendingDelete, refresh]);

  const cancelDelete = useCallback(() => setPendingDelete(null), []);

  return { images, refresh, pendingDelete, requestDelete, confirmDelete, cancelDelete };
}
