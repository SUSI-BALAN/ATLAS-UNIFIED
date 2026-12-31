import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approvedRepositoryUrl, safeSegment, trustedSender } from '../packages/security/src/index.ts';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
test('desktop development profile resolves inside this workspace', () => {
  const source = readFileSync('apps/desktop/electron/main.ts','utf8');
  const relative = source.match(/const profile = path.resolve\(__dirname, '([^']+)'/)[1];
  assert.equal(path.resolve('apps/desktop/dist-electron',relative,'.local','desktop-development'),path.resolve('.local/desktop-development'));
});
test('URL boundary rejects credentials, ports, traversal, local hosts and non-HTTPS', () => {
  for (const value of ['http://github.com/a/b','https://github.com:443/a/b','https://x@github.com/a/b','https://github.com.evil.test/a/b','https://127.0.0.1/a/b','https://github.com/a/../b','https://github.com/a/%2e%2e/b','https://github.com/a/b?x=1','https://github.com/a/b#x','https://github.com/a\\b/c','https://github.com/a/CON','file:///a/b']) assert.equal(approvedRepositoryUrl(value),false,value);
  for (const value of ['https://github.com/team/repo','https://gitlab.com/team/subgroup/repo','https://codeberg.org/team/repo.git']) assert.equal(approvedRepositoryUrl(value),true,value);
});
test('Windows path segment lexical restrictions', () => {
  for (const value of ['..','CON.txt','nul','COM1','a:b','/root','a\\b','name.']) assert.equal(safeSegment(value),false,value);
});
test('IPC sender policy rejects other frames and origins', () => {
  assert.equal(trustedSender(1,1,true,'atlas://app/index.html'),true);
  for (const args of [[2,1,true,'atlas://app/index.html'],[1,1,false,'atlas://app/index.html'],[1,1,true,'https://evil.test'],[1,1,true,'atlas://app/index.html?x']]) assert.equal(trustedSender(...args),false);
});
test('Stage 0 document and ZIP hashes remain identical', () => {
  const records = JSON.parse(readFileSync('docs/testing/stage0-hashes.json','utf8').replace(/^\uFEFF/,''));
  assert.equal(records.length,10);
  for (const record of records) assert.equal(createHash('sha256').update(readFileSync(record.Path)).digest('hex').toUpperCase(),record.SHA256,record.Path);
});
test('shared packages have no platform privileged imports', () => {
  for (const pkg of ['contracts','validation','security','ui-tokens']) {
    for (const file of readdirSync(`packages/${pkg}/src`)) {
      const text = readFileSync(`packages/${pkg}/src/${file}`,'utf8');
      assert.doesNotMatch(text,/from\s+['"](?:node:|electron|react-native|fs['"]|child_process)/);
    }
  }
});
