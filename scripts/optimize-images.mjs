import { mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const input = process.argv[2];
if (!input) {
  console.error('PNG 폴더 경로를 넣어 주세요.');
  process.exit(1);
}
const output = join(root, 'public', 'images');
mkdirSync(output, { recursive: true });

const BACKGROUNDS = ['entrance', 'door', 'door-open', 'room', 'clock', 'bag', 'plant', 'chest', 'letter-desk', 'key-scene', 'workshop', 'record-room', 'safe', 'exit', 'success'];
const SMALL = { 'open-chest': 480, device: 420, radio: 440, scroll: 640, vehicles: 1100, key: 96 };

const jobs = [
  ...BACKGROUNDS.map((name) => [name, 780, 68]),
  ...Object.entries(SMALL).map(([name, width]) => [name, width, 78]),
];

for (const [name, width, quality] of jobs) {
  const target = join(output, `${name}.webp`);
  await sharp(join(input, `${name}.png`)).resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toFile(target);
  console.log(`${name}.webp  ${Math.round(statSync(target).size / 1024)}KB`);
}
