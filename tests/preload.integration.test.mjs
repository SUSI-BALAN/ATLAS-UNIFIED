import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('built preload exposes only fixed operations and forwards no Electron objects', async () => {
  const calls = [];
  let bridge;
  const sandbox = {
    require(name) {
      assert.equal(name, 'electron', 'sandboxed preload must not load other modules');
      return {
        contextBridge: { exposeInMainWorld(key, value) { assert.equal(key, 'atlas'); bridge = value; } },
        ipcRenderer: { invoke(...args) { calls.push(args); return Promise.resolve('fixture'); } }
      };
    }
  };
  vm.runInNewContext(readFileSync('apps/desktop/dist-electron/preload.cjs', 'utf8'), sandbox, { timeout: 1000 });
  assert.deepEqual(Object.keys(bridge).sort(), ['getInfo', 'getTheme', 'setTheme', 'vault']);
  assert.equal(Object.isFrozen(bridge), true);
  assert.deepEqual(Object.keys(bridge.vault).sort(), ['create', 'importRepository', 'list', 'previewFile', 'remove', 'update']);
  assert.equal(Object.isFrozen(bridge.vault), true);
  await bridge.getInfo();
  await bridge.getTheme();
  await bridge.setTheme('light');
  await bridge.vault.list();
  await bridge.vault.importRepository('https://github.com/example/project');
  await bridge.vault.previewFile('id', 'README.md');
  await bridge.vault.create({ title: 'test', description: '' });
  await bridge.vault.update('id', { title: 'edit', description: '' });
  await bridge.vault.remove('id');
  assert.deepEqual(calls, [['app:info'], ['theme:get'], ['theme:set', 'light'],
    ['vault:list'], ['vault:import-repository', 'https://github.com/example/project'], ['vault:preview-file', 'id', 'README.md'], ['vault:create', { title: 'test', description: '' }],
    ['vault:update', 'id', { title: 'edit', description: '' }], ['vault:remove', 'id']]);
  assert.equal(bridge.send, undefined);
  assert.equal(bridge.invoke, undefined);
});
