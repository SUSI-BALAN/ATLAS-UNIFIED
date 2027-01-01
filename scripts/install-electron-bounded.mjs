// Official locked Electron artifact, bounded transport, original checksum verifier.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { downloadArtifact } from '@electron/get';
const require = createRequire(import.meta.url);
const lock = require('../package-lock.json');
const version = lock.packages['node_modules/electron'].version;
if (require('electron/package.json').version !== version) throw new Error('Installed/locked version mismatch');
if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('This recovery installer is Windows x64 only');
const cacheRoot = path.resolve('.local/electron-cache');
const tempDirectory = path.resolve('.local/tmp');
const checksums = require('electron/checksums.json');
const minimumFree = 10 * 1024 ** 3;
function capacity() {
  const stat = fs.statfsSync('.');
  if (stat.bavail * stat.bsize < minimumFree + 1024 ** 3) throw new Error('Insufficient headroom above 10 GiB reserve');
}
capacity();
for (const directory of [path.resolve('.local'), cacheRoot, tempDirectory]) {
  fs.mkdirSync(directory, { recursive: true });
  const stat = fs.lstatSync(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Electron cache and temporary paths must be real directories');
}
const downloader = {
  async download(url, destination) {
    const expected = `https://github.com/electron/electron/releases/download/v${version}/electron-v${version}-win32-x64.zip`;
    if (url !== expected) throw new Error('Non-official artifact URL rejected');
    const head = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(20000) });
    const size = Number(head.headers.get('content-length'));
    if (!head.ok || !Number.isSafeInteger(size) || size <= 0 || size > 512 * 1024 ** 2) throw new Error('Invalid artifact size');
    const file = fs.openSync(destination, 'wx');
    try {
      const chunk = 4 * 1024 ** 2;
      for (let offset = 0; offset < size; offset += chunk) {
        capacity();
        const end = Math.min(offset + chunk, size) - 1;
        const response = await fetch(url, { headers: { Range: `bytes=${offset}-${end}` }, signal: AbortSignal.timeout(30000) });
        const finalUrl = new URL(response.url);
        if (finalUrl.protocol !== 'https:' || finalUrl.hostname !== 'release-assets.githubusercontent.com') throw new Error('Unexpected asset origin');
        if (response.status !== 206 || response.headers.get('content-range') !== `bytes ${offset}-${end}/${size}`) throw new Error('Unexpected byte range');
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length !== end - offset + 1) throw new Error('Truncated byte range');
        let written = 0;
        while (written < bytes.length) written += fs.writeSync(file, bytes, written);
        console.log(`Downloaded ${end + 1}/${size} bytes`);
      }
    } finally { fs.closeSync(file); }
  }
};
await downloadArtifact({ version, artifactName: 'electron', platform: 'win32', arch: 'x64', checksums, cacheRoot, tempDirectory, downloader });
console.log('Official ZIP checksum verified; running the pinned installer from cache.');
execFileSync(process.execPath, ['node_modules/electron/install.js'], { stdio: 'inherit', timeout: 60000, env: { ...process.env, electron_config_cache: cacheRoot } });
if (fs.readFileSync('node_modules/electron/dist/version', 'utf8').trim() !== version) throw new Error('Extracted version mismatch');
console.log(`Installed locked Electron ${version}`);
