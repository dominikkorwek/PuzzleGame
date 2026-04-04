import { Asset } from 'expo-asset';

/** `moduleId` = wartość z `require('./zdjecie.jpg')` — zasób z bundla. */
export async function resolveBundledImageUri(moduleId: number): Promise<string> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  if (!uri) {
    throw new Error('Nie udało się przygotować pliku zasobu');
  }
  return uri;
}
