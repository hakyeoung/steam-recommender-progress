import { existsSync, readdirSync, rmdirSync, unlinkSync, readFileSync, writeFileSync, mkdirSync, lstatSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = join(projectRoot, 'dist');
function emptyDirectory(directory) {
  if (!directory.startsWith(outputDirectory) || lstatSync(directory).isSymbolicLink()) throw new Error('Unsafe build output path');
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const target = join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error('Unexpected link in build output');
    if (entry.isDirectory()) { emptyDirectory(target); rmdirSync(target); } else unlinkSync(target);
  }
}
if (existsSync(outputDirectory)) emptyDirectory(outputDirectory);
await build({ root: projectRoot, build: { outDir: outputDirectory, emptyOutDir: false } });
// Both previously deployed presentation URLs serve the same final deck.
// Only entry-point resource URLs change depth; shared assets remain one copy.
mkdirSync(join(outputDirectory, 'progress'), { recursive: true });
const html = readFileSync(join(outputDirectory, 'index.html'), 'utf8');
writeFileSync(join(outputDirectory, 'progress', 'index.html'), html.replaceAll('="./', '="../'));
