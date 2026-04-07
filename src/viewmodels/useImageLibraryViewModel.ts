import { useState, useEffect, useCallback } from 'react';
import { ImageLibraryRepository } from '../repositories/ImageLibraryRepository';
import { ImageLibraryEntry } from '../db/schema';

export function useImageLibraryViewModel() {
  const [images, setImages] = useState<ImageLibraryEntry[]>([]);

  const refresh = useCallback(() => {
    setImages(ImageLibraryRepository.getAll());
  }, []);

  useEffect(() => {
    refresh();
  }, []);

  const deleteImage = useCallback((id: number) => {
    ImageLibraryRepository.deleteById(id);
    refresh();
  }, [refresh]);

  return { images, deleteImage, refresh };
}
