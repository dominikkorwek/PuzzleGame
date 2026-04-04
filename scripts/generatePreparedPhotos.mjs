/**
 * Skanuje assets/prepared_photos i generuje src/config/preparedPhotos.generated.ts
 * ze statycznymi require(...) — Metro ich wymaga.
 *
 * Uruchom: npm run prepare-photos
 * (uruchamia się też przed npm start przez prestart)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const photosDir = path.join(root, 'assets', 'prepared_photos');
const outFile = path.join(root, 'src', 'config', 'preparedPhotos.generated.ts');

const EXT = /\.(png|jpe?g|webp)$/i;

if (!fs.existsSync(photosDir)) {
  fs.mkdirSync(photosDir, { recursive: true });
}

const files = fs
  .readdirSync(photosDir)
  .filter((name) => EXT.test(name) && !name.startsWith('.'))
  .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

const relRequire = (file) =>
  `require(${JSON.stringify(`../../assets/prepared_photos/${file}`)})`;

const lines = files.map((file) => {
  const id = file;
  const label = file;
  return `  { id: ${JSON.stringify(id)}, label: ${JSON.stringify(label)}, source: ${relRequire(file)} }`;
});

const body = `/**
 * AUTO-GENERATED — nie edytuj ręcznie.
 * Dodaj pliki do assets/prepared_photos/ i uruchom: npm run prepare-photos
 */

export type PreparedPhoto = {
  id: string;
  label: string;
  source: number;
};

export const PREPARED_PHOTOS: PreparedPhoto[] = [
${lines.join(',\n')}
];
`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, body, 'utf8');
console.log(`prepared_photos: ${files.length} plik(ów) → ${path.relative(root, outFile)}`);
