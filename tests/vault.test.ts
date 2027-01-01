import { describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openVault, type VaultDatabase } from '@atlas-unified/vault';

function adapter(db: DatabaseSync): VaultDatabase {
  return {
    async execute(sql, values = []) { db.prepare(sql).run(...values); },
    async all(sql, values = []) { return db.prepare(sql).all(...values); },
    async transaction(work) {
      db.exec('BEGIN IMMEDIATE');
      try { await work(); db.exec('COMMIT'); }
      catch (error) { db.exec('ROLLBACK'); throw error; }
    }
  };
}
describe('local vault', () => {
  it('persists edits across connections and deletes records', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'atlas-vault-test-'));
    const file = path.join(dir, 'test.sqlite');
    let db = new DatabaseSync(file);
    try {
      let vault = await openVault(adapter(db), randomUUID);
      const record = await vault.create({ title: ' Example ', description: ' notes ' });
      expect(record.title).toBe('Example');
      await vault.update(record.id, { title: 'Edited', description: '' });
      db.close(); db = new DatabaseSync(file);
      vault = await openVault(adapter(db), randomUUID);
      expect((await vault.list())[0].title).toBe('Edited');
      await vault.remove(record.id);
      expect(await vault.list()).toEqual([]);
    } finally { db.close(); rmSync(dir, { recursive: true, force: true }); }
  });
  it('rejects invalid input and binds SQL text', async () => {
    const db = new DatabaseSync(':memory:');
    try {
      const vault = await openVault(adapter(db), randomUUID);
      await expect(vault.create({ title: ' ', description: '' })).rejects.toThrow();
      await expect(vault.remove('bad-id')).rejects.toThrow();
      await vault.create({ title: "'); DROP TABLE vault_records; --", description: '' });
      expect(await vault.list()).toHaveLength(1);
    } finally { db.close(); }
  });
  it('rejects future schemas without changing them', async () => {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec('CREATE TABLE vault_schema (version INTEGER NOT NULL); INSERT INTO vault_schema VALUES (99)');
      await expect(openVault(adapter(db), randomUUID)).rejects.toThrow('Unsupported vault version');
      expect(db.prepare('SELECT version FROM vault_schema').get()?.version).toBe(99);
    } finally { db.close(); }
  });
});
