import { copyFile, mkdir } from 'node:fs/promises';

await mkdir(new URL('./public/', import.meta.url), { recursive: true });
await Promise.all(['index.html', 'game.js', 'style.css', 'aquatic-circus.wav', 'nekopin-games.png'].map(file =>
  copyFile(new URL(file, import.meta.url), new URL('./public/' + file, import.meta.url))));
