import * as FileSystemLegacy from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import type { File } from 'expo-file-system';

/**
 * URI zwracane przez ImageManipulator (cache) bywają zakodowane, np. `%40anonymous%2FPuzzleGame...`,
 * a na dysku katalog nazywa się `@anonymous/...`. Natywne kopiowanie potrzebuje prawdziwej ścieżki,
 * więc dekodujemy część po `file://` (wielokrotnie, bo bywa podwójnie zakodowana).
 */
export function decodeFileUri(uri: string): string {
  const prefix = 'file://';
  if (!uri.startsWith(prefix)) return uri;
  let cur = uri.slice(prefix.length);
  for (let i = 0; i < 3; i++) {
    let next: string;
    try {
      next = decodeURIComponent(cur);
    } catch {
      break;
    }
    if (next === cur) break;
    cur = next;
  }
  return `${prefix}${cur}`;
}

/**
 * Kopiuje plik z cache ImageManipulatora. Zwraca `true`, gdy się udało.
 * Expo Go często nie pozwala odczytać plików z cache, więc wołający powinien mieć fallback.
 */
export async function copyCacheFile(fromUri: string, toUri: string): Promise<boolean> {
  try {
    await FileSystemLegacy.copyAsync({ from: decodeFileUri(fromUri), to: toUri });
    return true;
  } catch (e) {
    console.warn('copyCacheFile: nie udało się skopiować:', e);
    return false;
  }
}

/**
 * Wykonuje operacje ImageManipulatora i zapisuje wynik bezpośrednio do `destFile` (w katalogu dokumentów).
 * Nie czytamy pliku z cache: wynik idzie w base64 i zapisujemy go sami. Expo Go nie czyta cache natywnie.
 */
export async function manipulateToFile(
  sourceUri: string,
  actions: ImageManipulator.Action[],
  destFile: File,
  compress: number
): Promise<{ width: number; height: number }> {
  const out = await ImageManipulator.manipulateAsync(sourceUri, actions, {
    format: ImageManipulator.SaveFormat.JPEG,
    compress,
    base64: true,
  });
  if (!out.base64) {
    throw new Error('ImageManipulator nie zwrócił danych base64');
  }
  const target = decodeFileUri(destFile.uri);
  if (destFile.exists) {
    destFile.delete();
  }
  await FileSystemLegacy.writeAsStringAsync(target, out.base64, {
    encoding: FileSystemLegacy.EncodingType.Base64,
  });
  const info = await FileSystemLegacy.getInfoAsync(target);
  if (!info.exists || !(info.size > 0)) {
    throw new Error(
      `Zapis zdjęcia nie powiódł się: ${target} (exists=${info.exists}, size=${info.exists ? info.size : 0})`
    );
  }
  console.log('manipulateToFile OK:', target, 'bytes:', info.size);
  return { width: out.width, height: out.height };
}
