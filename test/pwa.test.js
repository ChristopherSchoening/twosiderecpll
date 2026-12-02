import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDir = new URL('../public/', import.meta.url);
const root = fileURLToPath(publicDir);
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => relative(root, join(f.parentPath, f.name)));

test('the service worker precaches every file of the app (except itself)', () => {
  const sw = readFileSync(new URL('sw.js', publicDir), 'utf8');
  const shell = new Function(`return ${/const SHELL = (\[[\s\S]*?\]);/.exec(sw)[1]}`)();
  assert.deepEqual(shell.filter((f) => f !== './').sort(), files.filter((f) => f !== 'sw.js').sort());
  assert.ok(shell.includes('./'));
});

test('the manifest points at icons and a start page that exist', () => {
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', publicDir), 'utf8'));
  assert.ok(files.includes('index.html') && manifest.start_url === './');
  for (const icon of manifest.icons) assert.ok(files.includes(icon.src), icon.src);
  assert.ok(manifest.icons.some((i) => i.sizes === '192x192') && manifest.icons.some((i) => i.sizes === '512x512'));
});
