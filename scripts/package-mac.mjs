import { access, cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { packager } from '@electron/packager';

if (process.platform !== 'darwin') {
  console.error('Run this command on macOS.');
  process.exit(1);
}

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '..');
await access(join(root, 'build', 'index.html'));
const stage = await mkdtemp(join(tmpdir(), 'strip-bay-'));
try {
  await cp(join(root, 'build'), join(stage, 'build'), { recursive: true });
  await cp(join(root, 'electron'), join(stage, 'electron'), { recursive: true });
  const source = require('../package.json');
  await writeFile(join(stage, 'package.json'), JSON.stringify({
    name: source.name, productName: source.productName, version: source.version,
    description: source.description, main: source.main
  }, null, 2));
  const outputs = await packager({
    dir: stage, name: source.productName, platform: 'darwin', arch: process.arch,
    electronVersion: require('electron/package.json').version,
    appBundleId: 'net.diegoalberti.stripbay', out: join(root, 'out'),
    asar: true, overwrite: true
  });
  console.log(outputs.join('\n'));
} finally {
  await rm(stage, { recursive: true, force: true });
}

