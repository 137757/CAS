import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const files = ['index.html', 'workbench.css', ...(await readdir(new URL('src/', root))).map(name => 'src/' + name)];
const hash = createHash('sha256');
for (const file of files) {
  const input = new URL(file, root);
  hash.update(file).update(readFileSync(input));
  if (file.endsWith('.mjs') && spawnSync(process.execPath, ['--check', input.pathname], { stdio: 'inherit' }).status !== 0) process.exit(1);
}
await mkdir(new URL('dist/src/', root), { recursive: true });
for (const file of files) await cp(new URL(file, root), new URL('dist/' + file, root));
await cp(new URL('LICENSE', root), new URL('dist/LICENSE', root));
const offlineSource = readFileSync(new URL('scripts/offline.js', root), 'utf8');
const offline = offlineSource
  .replace('BUILD_ID', hash.update(offlineSource).digest('hex').slice(0, 16))
  .replace('BUILD_FILES', JSON.stringify(['./', ...files.map(file => './' + file)]));
await writeFile(new URL('dist/offline.js', root), offline);
