import { Image } from 'react-native';
import { File } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';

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
 * Zwraca URI do użycia dalej: oryginał albo zmniejszony JPEG w cache (mniejsze zużycie RAM przy krojeniu puzzli).
 */
export async function downscaleImageUriIfLarge(uri: string, maxEdge: number): Promise<string> {
  try {
    const { width, height } = await getImageDimensions(uri);
    const maxD = Math.max(width, height);

    if (shouldForceDownscaleByFileSize(uri, maxD, maxEdge)) {
      const out = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: maxEdge } }], {
        format: ImageManipulator.SaveFormat.JPEG,
        compress: 0.86,
      });
      return out.uri;
    }

    if (maxD <= maxEdge) return uri;
    const scale = maxEdge / maxD;
    const newW = Math.max(1, Math.round(width * scale));
    const newH = Math.max(1, Math.round(height * scale));
    const out = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: newW, height: newH } }], {
      format: ImageManipulator.SaveFormat.JPEG,
      compress: 0.86,
    });
    return out.uri;
  } catch {
    const out = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: maxEdge } }], {
      format: ImageManipulator.SaveFormat.JPEG,
      compress: 0.86,
    });
    return out.uri;
  }
}
