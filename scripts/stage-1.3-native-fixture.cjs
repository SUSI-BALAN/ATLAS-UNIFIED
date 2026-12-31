/* eslint-disable @typescript-eslint/no-require-imports -- Match the built Electron CommonJS entry and sandbox preload loader. */
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const mode = process.argv.at(-1) || 'ready';
app.enableSandbox();
const profileBase = process.env.ATLAS_DIAGNOSTIC_PROFILE_ROOT
  ? path.resolve(process.env.ATLAS_DIAGNOSTIC_PROFILE_ROOT)
  : path.resolve('.local/stage-1.3');
const root = path.join(profileBase, `cjs-${mode}-${process.pid}`);
const logDirectory = path.join(root, 'logs');
const userData = path.join(root, 'user-data');
const sessionData = path.join(root, 'session-data');
for (const directory of [logDirectory, userData, sessionData]) fs.mkdirSync(directory, { recursive: true });
app.setPath('userData', userData);
app.setPath('sessionData', sessionData);
app.commandLine.appendSwitch('enable-logging', 'file');
app.commandLine.appendSwitch('log-file', path.join(logDirectory, 'chromium.log'));
app.commandLine.appendSwitch('log-level', '0');

const record = (event, details = {}) => {
  const entry = JSON.stringify({ time: new Date().toISOString(), pid: process.pid, mode, event, ...details });
  fs.appendFileSync(path.join(logDirectory, 'lifecycle.jsonl'), `${entry}\n`);
  console.log(entry);
};
const fail = (event, error) => {
  record(event, { error: error instanceof Error ? error.message : String(error) });
  app.exit(1);
};
const timeout = setTimeout(() => fail('timeout', '15 seconds'), 15000);
process.on('uncaughtException', error => fail('uncaughtException', error));
process.on('unhandledRejection', error => fail('unhandledRejection', error));
app.on('will-finish-launching', () => record('will-finish-launching'));
app.on('ready', () => record('ready-event'));
app.on('child-process-gone', (_event, details) => record('child-process-gone', details));
app.on('render-process-gone', (_event, _webContents, details) => record('render-process-gone', details));
record('main-start', { execPath: process.execPath, cwd: process.cwd(), electron: process.versions.electron });

app.whenReady().then(async () => {
  record('app-ready');
  if (mode === 'ready') {
    clearTimeout(timeout);
    app.exit(0);
    return;
  }
  const preload = mode === 'preload' ? path.join(__dirname, 'stage-1.3-preload.cjs') : undefined;
  const window = new BrowserWindow({
    show: false,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, preload }
  });
  record('browser-window-created', window.webContents.getLastWebPreferences());
  window.webContents.on('did-start-loading', () => record('renderer-start-loading'));
  window.webContents.on('preload-error', (_event, preloadPath, error) => record('preload-error', { preloadPath, error: error.message }));
  window.webContents.on('did-fail-load', (_event, code, description) => record('did-fail-load', { code, description }));
  window.webContents.on('render-process-gone', (_event, details) => record('renderer-gone', details));
  if (mode === 'window') {
    record('window-created-success');
    clearTimeout(timeout);
    app.exit(0);
    return;
  }
  await window.loadFile(path.join(__dirname, 'stage-1.3-fixture.html'));
  record('renderer-loaded');
  const result = await window.webContents.executeJavaScript(`({ title: document.title, body: document.body.textContent.trim(), bridge: window.stage13?.status, node: typeof window.require })`);
  record('renderer-result', result);
  if (result.title !== 'Stage 1.3 Fixture' || result.body !== 'renderer-ready' || result.node !== 'undefined') throw new Error('Renderer isolation assertion failed');
  if (mode === 'preload' && result.bridge !== 'preload-ready') throw new Error('Sandboxed preload assertion failed');
  clearTimeout(timeout);
  app.exit(0);
}, error => fail('app-ready-rejected', error));
