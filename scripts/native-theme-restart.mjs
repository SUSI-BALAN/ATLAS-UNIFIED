// Exercises a real Electron restart in an isolated copy of the built application.
// The normal development profile is never opened or changed.
import { spawn } from 'node:child_process';
import { cp, lstat, mkdir, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'win32' || process.arch !== 'x64') {
  throw new Error('Native theme restart verification requires Windows x64');
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const local = path.join(root, '.local');
await mkdir(local, { recursive: true });
const localInfo = await lstat(local);
if (!localInfo.isDirectory() || localInfo.isSymbolicLink()) {
  throw new Error('Local test storage must be a real directory');
}

const electron = path.join(root, 'node_modules', 'electron', 'dist', 'electron.exe');
const source = path.join(root, 'apps', 'desktop');
const temporary = await mkdtemp(path.join(local, 'theme-restart-'));
const destination = path.join(temporary, 'apps', 'desktop');
const fixtureMain = path.join(destination, 'dist-electron', 'main.cjs');
const phaseScript = path.join(root, 'scripts', 'native-theme-restart-phase.cjs');

async function runPhase(phase) {
  const environment = { ...process.env };
  delete environment.ELECTRON_RUN_AS_NODE;
  await new Promise((resolve, reject) => {
    const child = spawn(electron, [phaseScript, fixtureMain, phase], {
      cwd: temporary,
      env: environment,
      stdio: 'inherit',
      windowsHide: true
    });
    const timer = setTimeout(() => child.kill(), 30000);
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`${phase} failed (exit ${code}, signal ${signal})`));
    });
  });
}

try {
  await mkdir(destination, { recursive: true });
  for (const relative of ['dist', 'dist-electron']) {
    const target = path.join(source, relative);
    const info = await lstat(target);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error(`${relative} must be a real build directory`);
    await cp(target, path.join(destination, relative), { recursive: true, errorOnExist: true, force: false });
  }
  for (const phase of ['set-light', 'verify-light', 'verify-dark']) await runPhase(phase);
  console.log('PASS: Light and Dark themes persist across isolated native Electron restarts');
} finally {
  await rm(temporary, { recursive: true, force: true });
}
