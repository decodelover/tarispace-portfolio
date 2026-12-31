import { cp, mkdir, readdir, rm, lstat } from 'node:fs/promises';
import { join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

// Only publish files that belong in a browser. Never publish repository root,
// backend, deployment scripts, documentation, or environment configuration.
const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'dist');
const publicDirectories = ['assets', 'css', 'fonts', 'img', 'js'];
const extensions = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico', '.ttf', '.woff', '.woff2', '.eot', '.otf', '.mp4', '.webm', '.pdf']);
const isPublic = (path) => !basename(path).startsWith('.') && extensions.has(extname(path).toLowerCase());
async function copyAsset(src, dest) {
  const stat = await lstat(src);
  if (stat.isSymbolicLink() || basename(src).startsWith('.')) throw new Error('Unexpected public asset type');
  if (stat.isDirectory()) {
    await mkdir(dest, {recursive: true});
    for (const entry of await readdir(src)) await copyAsset(join(src, entry), join(dest, entry));
  } else if (stat.isFile() && isPublic(src)) {
    await cp(src, dest, { errorOnExist: true, force: false });
  } else { throw new Error('Unexpected public asset extension'); }
}
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const name of await readdir(root)) {
  if (name.endsWith('.html') || name === 'favicon.svg' || publicDirectories.includes(name)) {
    await copyAsset(join(root, name), join(out, name));
  }
}
console.log('Public-only static build complete.');
