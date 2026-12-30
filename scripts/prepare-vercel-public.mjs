import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Expected dist/index.html to exist before preparing Vercel public/.');
  process.exit(1);
}

// Remove any stale files from previous Vercel builds
fs.rmSync(publicDir, { recursive: true, force: true });

// Copy completed dist/ output (including dist/assets and dist/src/assets) into public/
fs.cpSync(distDir, publicDir, { recursive: true, force: true });

console.log('Copied dist/ -> public/ cleanly for Vercel static asset serving.');
