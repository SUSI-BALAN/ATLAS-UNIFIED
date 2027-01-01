import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge } from '@atlas-unified/contracts';
const bridge: DesktopBridge = Object.freeze({
  getInfo: () => ipcRenderer.invoke('app:info'),
  getTheme: () => ipcRenderer.invoke('theme:get'),
  setTheme: (theme: 'dark' | 'light') => ipcRenderer.invoke('theme:set', theme)
  ,vault: Object.freeze({
    previewFile: (id: string, file: string) => ipcRenderer.invoke('vault:preview-file', id, file),
    importRepository: (url: string) => ipcRenderer.invoke('vault:import-repository', url),
    list: () => ipcRenderer.invoke('vault:list'),
    create: (input: Parameters<DesktopBridge['vault']['create']>[0]) => ipcRenderer.invoke('vault:create', input),
    update: (id: string, input: Parameters<DesktopBridge['vault']['update']>[1]) => ipcRenderer.invoke('vault:update', id, input),
    remove: (id: string) => ipcRenderer.invoke('vault:remove', id)
  })
});
contextBridge.exposeInMainWorld('atlas', bridge);
