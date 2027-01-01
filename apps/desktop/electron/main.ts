import { app, BrowserWindow, ipcMain, protocol, session } from 'electron';
import { readFile, writeFile, lstat, rename } from 'node:fs/promises';
import { mkdirSync, lstatSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { themeSchema } from '@atlas-unified/validation';
import { trustedSender } from '@atlas-unified/security';
import type { Theme } from '@atlas-unified/contracts';
import { openDesktopVault } from './vault';

app.setName('ATLAS UNIFIED Development');
app.enableSandbox();
const profile = path.resolve(__dirname, '../../..', '.local', 'desktop-development');
// Check the workspace ancestry before Chromium can create any profile files.
for (const target of [path.dirname(profile), profile, path.join(profile,'chromium')]) {
  try { mkdirSync(target); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  const stat = lstatSync(target);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Development storage must be a real directory');
}
app.setPath('userData', profile);
app.setPath('sessionData', path.join(profile, 'chromium'));
protocol.registerSchemesAsPrivileged([{scheme:'atlas',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; object-src 'none'";
let theme: Theme = 'dark';
let window: BrowserWindow;
awaitStart();
async function awaitStart() {
  if (!app.requestSingleInstanceLock()) { app.quit(); return; }
  await app.whenReady();
  if ((await lstat(profile)).isSymbolicLink()) throw new Error('Development profile must not be a link');
  const storage = await openDesktopVault(profile);
  app.once('will-quit', () => storage.close());
  const settings = path.join(profile, 'theme.json');
  try {
    if ((await lstat(settings)).isSymbolicLink()) throw new Error('Settings link rejected');
    const data = await readFile(settings, 'utf8');
    theme = themeSchema.parse(JSON.parse(data));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  protocol.handle('atlas', async request => {
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.host !== 'app' || url.search || url.hash) return new Response(null,{status:403});
    const relative = url.pathname.slice(1);
    if (!(relative === 'index.html' || /^assets\/[\w.-]+\.(js|css)$/.test(relative))) return new Response(null,{status:404});
    try {
      const data = await readFile(path.join(__dirname,'../dist',relative));
      const type = relative.endsWith('.js') ? 'text/javascript' : relative.endsWith('.css') ? 'text/css' : 'text/html';
      return new Response(Uint8Array.from(data), {headers:{'Content-Type':type,'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff'}});
    } catch { return new Response(null,{status:404}); }
  });
  window = new BrowserWindow({width:1180,height:800,minWidth:760,minHeight:560,show:false,backgroundColor:'#10151f',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webSecurity:true,webviewTag:false,allowRunningInsecureContent:false}});
  window.webContents.setWindowOpenHandler(() => ({action:'deny'}));
  window.webContents.on('will-navigate', event => event.preventDefault());
  window.webContents.on('will-attach-webview', event => event.preventDefault());
  const register = (channel: string, count: number, action: (...args: unknown[]) => unknown) => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      if (!trustedSender(event.sender.id,window.webContents.id,event.senderFrame === window.webContents.mainFrame,event.senderFrame?.url ?? '') || args.length !== count) throw new Error('IPC denied');
      return action(...args);
    });
  };
  register('app:info',0,() => ({name:'ATLAS UNIFIED',version:'0.1.0',profile:'development',api:'disabled'}));
  register('theme:get',0,() => theme);
  register('vault:preview-file',2,(id,file) => storage.vault.previewFile(id as string,file as string));
  register('vault:list',0,() => storage.vault.list());
  register('vault:import-repository',1,url => storage.vault.importRepository(url as string));
  register('vault:create',1,input => storage.vault.create(input as Parameters<typeof storage.vault.create>[0]));
  register('vault:update',2,(id,input) => storage.vault.update(id as string,input as Parameters<typeof storage.vault.update>[1]));
  register('vault:remove',1,id => storage.vault.remove(id as string));
  register('theme:set',1,async value => {
    const next = themeSchema.parse(value);
    // Memory changes only after the isolated preference file has been written.
    const temporary = path.join(profile,`theme-${randomUUID()}.tmp`);
    await writeFile(temporary,JSON.stringify(next),{flag:'wx'});
    await rename(temporary,settings);
    theme = next;
    return theme;
  });
  await window.loadURL('atlas://app/index.html');
  window.show();
}
process.on('unhandledRejection', () => { console.error('Desktop initialization or operation failed'); app.exit(1); });
app.on('window-all-closed', () => app.quit());
