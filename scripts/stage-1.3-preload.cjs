/* eslint-disable @typescript-eslint/no-require-imports -- Electron sandboxed preload exposes a restricted CommonJS loader. */
const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('stage13', Object.freeze({ status: 'preload-ready' }));

