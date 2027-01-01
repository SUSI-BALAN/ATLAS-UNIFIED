// Launched only by native-theme-restart.mjs in a disposable application copy.
const { app } = require('electron');
const [fixtureMain, phase] = process.argv.slice(2);
if (!['set-light', 'verify-light', 'verify-dark'].includes(phase)) throw new Error('Unknown test phase');

const timer = setTimeout(() => {
  console.error(`FAIL: ${phase} timed out`);
  app.exit(1);
}, 15000);

app.once('browser-window-created', (_event, window) => {
  window.webContents.once('did-finish-load', async () => {
    try {
      const result = await window.webContents.executeJavaScript(`(async () => {
        const phase = ${JSON.stringify(phase)};
        async function waitFor(predicate) {
          for (let attempt = 0; attempt < 50; attempt++) {
            if (await predicate()) return;
            await new Promise(resolve => setTimeout(resolve, 100));
          }
          throw new Error('Theme state did not settle');
        }
        await waitFor(() => Boolean(window.atlas && document.querySelector('nav button')));
        const initial = await window.atlas.getTheme();
        const expected = phase === 'verify-light' ? 'light' : 'dark';
        if (initial !== expected) throw new Error('Saved theme did not survive restart');
        await waitFor(() => document.documentElement.dataset.theme === expected);
        [...document.querySelectorAll('nav button')]
          .find(button => button.textContent === 'Settings').click();
        await waitFor(() => Boolean(document.querySelector('button[aria-pressed]')));
        const selected = [...document.querySelectorAll('button[aria-pressed]')]
          .find(button => button.textContent.toLowerCase() === expected);
        if (selected?.getAttribute('aria-pressed') !== 'true') {
          throw new Error('Visible theme selection differs from saved theme');
        }
        if (phase !== 'verify-dark') {
          const next = phase === 'set-light' ? 'light' : 'dark';
          [...document.querySelectorAll('button[aria-pressed]')]
            .find(button => button.textContent.toLowerCase() === next).click();
          await waitFor(async () => document.documentElement.dataset.theme === next
            && await window.atlas.getTheme() === next);
        }
        return { initial, phase };
      })()`);
      console.log(`PASS: ${result.phase}, loaded ${result.initial}`);
      clearTimeout(timer);
      app.exit(0);
    } catch (error) {
      console.error(`FAIL: ${phase}`, error);
      clearTimeout(timer);
      app.exit(1);
    }
  });
  window.webContents.once('did-fail-load', (_event, code) => {
    console.error(`FAIL: ${phase} renderer load ${code}`);
    clearTimeout(timer);
    app.exit(1);
  });
});

require(fixtureMain);
