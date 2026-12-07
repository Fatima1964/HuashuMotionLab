import { cp, mkdir, readFile, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const destination = path.join(root, 'dist');
const files = ['index.html', 'styles.css', 'story-engine.css', 'app.js', 'assets', 'vendor'];
const artwork = ['superhero-world.webp', 'lion-world.webp', 'garden-world.webp', 'ocean-world.webp', 'characters.webp', 'character-poses.webp', 'character-actions.webp'];

for (const file of [...files, ...artwork.map(name => `assets/${name}`)]) {
  await stat(path.join(root, file)).catch(() => {
    throw new Error(`Missing required website asset: ${file}`);
  });
}

const html = await readFile(path.join(root, 'index.html'), 'utf8');
for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
  const value = match[1];
  if (/^(?:[a-z]+:|#|\/\/)/i.test(value)) continue;
  const file = value.split(/[?#]/)[0];
  if (file) await stat(path.join(root, file));
}

await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
for (const file of files) await cp(path.join(root, file), path.join(destination, file), { recursive: true });
console.log('Built Wonder Tales with four story worlds and three character pose sheets.');
