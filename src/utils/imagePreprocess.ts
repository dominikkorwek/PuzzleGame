import { Image } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { manipulateToFile } from './fileUri';

export function getImageDimensions(uri: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    Image.getSize(uri, (width, height) => resolve({ width, height }), reject);
  });
}

/**
 * Duży plik + „mała” zgłoszona rozdzielczość → częsty błąd przy 8K (getSize zwraca miniatury).
 * Wtedy zmniejszamy po szerokości przez manipulator, bez ufania width/height.
 */
function shouldForceDownscaleByFileSize(
  uri: string,
  reportedMaxEdge: number,
  maxEdge: number
): boolean {
  if (reportedMaxEdge > maxEdge) return false;
  try {
    const f = new File(uri);
    if (!f.exists) return false;
    const sz = f.info().size ?? 0;
    return sz >= 2_500_000;
  } catch {
    return false;
  }
}

/**
 * Zwraca URI do użycia dalej: oryginał (gdy mały) albo zmniejszony JPEG zapisany w `destFile`
 * (albo w katalogu roboczym, gdy `destFile` nie podano). Wynik nigdy nie leży w cache.
 */
export async function downscaleImageUriIfLarge(
  uri: string,
  maxEdge: number,
  destFile?: File
): Promise<string> {
  const target = destFile ?? new File(workDir(), `scaled_${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`);
  const resizeTo = async (actions: ImageManipulator.Action[]) => {
    await manipulateToFile(uri, actions, target, 0.86);
    return target.uri;
  };

  try {
    const { width, height } = await getImageDimensions(uri);
    const maxD = Math.max(width, height);

    if (shouldForceDownscaleByFileSize(uri, maxD, maxEdge)) {
      return await resizeTo([{ resize: { width: maxEdge } }]);
    }

    if (maxD <= maxEdge) return uri;
    const scale = maxEdge / maxD;
    const newW = Math.max(1, Math.round(width * scale));
    const newH = Math.max(1, Math.round(height * scale));
    return await resizeTo([{ resize: { width: newW, height: newH } }]);
  } catch {
    return await resizeTo([{ resize: { width: maxEdge } }]);
  }
}

/** Katalog roboczy na pliki tymczasowe (w dokumentach, nie w cache). */
export function workDir(): Directory {
  const dir = new Directory(Paths.document, 'image_work');
  dir.create({ idempotent: true });
  return dir;
}
