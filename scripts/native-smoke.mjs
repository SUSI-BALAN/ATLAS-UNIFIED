// Run with the installed Electron binary, after npm run build. Uses only the
// application's separate development profile; does not imply owner GUI acceptance.
import { app, BrowserWindow } from 'electron';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { setTimeout, clearTimeout } from 'node:timers';
import { setTimeout as delay } from 'node:timers/promises';

const timeout = setTimeout(() => { console.error('FAIL: native smoke timed out'); app.exit(1); }, 30000);
process.prependListener('unhandledRejection', error => {
  console.error('Native startup rejection:', error instanceof Error ? error.message : 'unknown rejection');
});
app.on('browser-window-created', (_event, window) => {
  window.webContents.on('did-fail-load', (_event, code, description) => console.error('Native load failure:', code, description));
  window.webContents.on('render-process-gone', (_event, details) => console.error('Renderer exited:', details.reason, details.exitCode));
  window.webContents.once('did-finish-load', async () => {
    try {
      for (let attempt = 0; attempt < 30; attempt++) {
        if (await window.webContents.executeJavaScript("document.querySelector('h1') !== null")) break;
        await delay(100);
      }
      const prefs = window.webContents.getLastWebPreferences();
      assert.equal(prefs.sandbox, true);
      assert.equal(prefs.contextIsolation, true);
      assert.equal(prefs.nodeIntegration, false);
      assert.equal(prefs.webSecurity, true);
      const initialWindowCount = BrowserWindow.getAllWindows().length;
      const result = await window.webContents.executeJavaScript(`(async () => {
        const before = await window.atlas.getTheme();
        const changed = await window.atlas.setTheme(before === 'dark' ? 'light' : 'dark');
        let rejected = false;
        try { await window.atlas.setTheme('invalid'); } catch { rejected = true; }
        const after = await window.atlas.getTheme();
        await window.atlas.setTheme(before);
        const headings = [];
        for (const page of ['Research', 'Vault', 'Dashboard', 'Settings']) {
          [...document.querySelectorAll('nav button')].find(b => b.textContent === page).click();
          await new Promise(resolve => setTimeout(resolve, 50));
          headings.push(document.querySelector('h1')?.textContent);
        }
        const themes = [];
        for (const label of ['Light', 'Dark']) {
          [...document.querySelectorAll('button')].find(b => b.textContent === label).click();
          await new Promise(resolve => setTimeout(resolve, 100));
          themes.push(document.documentElement.dataset.theme);
        }
        [...document.querySelectorAll('button')].find(b => b.textContent === (before === 'dark' ? 'Dark' : 'Light')).click();
        await new Promise(resolve => setTimeout(resolve, 100));
        let networkDenied = false;
        try { await fetch('https://example.com'); } catch { networkDenied = true; }
        window.open('https://example.com');
        return { keys: Object.keys(window.atlas).sort(), node: typeof window.require,
          title: document.title, heading: document.querySelector('h1')?.textContent,
          info: await window.atlas.getInfo(), changed, after, rejected, headings, themes, networkDenied };
      })()`);
      assert.deepEqual(result.keys, ['getInfo', 'getTheme', 'setTheme', 'vault']);
      assert.equal(result.node, 'undefined');
      assert.equal(result.title, 'ATLAS UNIFIED');
      assert.equal(result.heading, 'Settings');
      assert.equal(result.info.api, 'disabled');
      assert.equal(result.changed, result.after);
      assert.equal(result.rejected, true);
      assert.deepEqual(result.headings, ['Research', 'Vault', 'A clear place to begin.', 'Settings']);
      assert.deepEqual(result.themes, ['light', 'dark']);
      assert.equal(result.networkDenied, true);
      await delay(100);
      assert.equal(BrowserWindow.getAllWindows().length, initialWindowCount);
      console.log('PASS: native startup, renderer, sandbox preferences, isolated bridge, all navigation, theme UI/IPC, CSP network denial and popup denial');
      clearTimeout(timeout);
      app.exit(0);
    } catch (error) {
      console.error('FAIL: native smoke', error);
      clearTimeout(timeout);
      app.exit(1);
    }
  });
});
createRequire(import.meta.url)('../apps/desktop/dist-electron/main.cjs');
