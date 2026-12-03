#!/usr/bin/env node
// Copy only the files the extension ships into dist/extension, so store
// packages and lint never pick up stray repo files. Add new top-level
// runtime files or folders to FILES.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist', 'extension');
const FILES = [
  'manifest.json',
  'redirects.json',
  'LICENSE',
  'css',
  'html',
  'js',
  'icon-16x16.png',
  'icon-32x32.png',
  'icon-48x48.png',
  'icon-64x64.png',
  'icon-128x128.png',
];

rmSync(out, { recursive: true, force: true });
for (const file of FILES) {
  const source = join(root, file);
  if (!existsSync(source)) throw new Error(`Missing extension file: ${file}`);
  cpSync(source, join(out, file), { recursive: true });
}
console.log(`Staged ${FILES.length} entries in dist/extension`);
