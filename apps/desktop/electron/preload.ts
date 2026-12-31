import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge } from '@atlas-unified/contracts';
const bridge: DesktopBridge = Object.freeze({
  getInfo: () => ipcRenderer.invoke('app:info'),
  getTheme: () => ipcRenderer.invoke('theme:get'),
  setTheme: (theme: 'dark' | 'light') => ipcRenderer.invoke('theme:set', theme)
});
contextBridge.exposeInMainWorld('atlas', bridge);
