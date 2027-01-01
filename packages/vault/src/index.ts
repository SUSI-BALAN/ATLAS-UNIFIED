import type { VaultRecord, VaultRepository } from '@atlas-unified/contracts';
import { vaultIdSchema, vaultInputSchema, repositoryFromUrl } from '@atlas-unified/validation';

type Parameter = string | number | null;
export interface VaultDatabase {
  execute(sql: string, parameters?: Parameter[]): Promise<void>;
  all(sql: string, parameters?: Parameter[]): Promise<Record<string, unknown>[]>;
  transaction(work: () => Promise<void>): Promise<void>;
}

// All SQL is application owned. User values are passed as bound parameters.
export { previewGitHubFile } from './preview';
export async function openVault(db: VaultDatabase, newId: () => string, now = () => new Date().toISOString(),
  preview?: (url: string, path: string) => Promise<string>): Promise<VaultRepository> {
  await db.transaction(async () => {
    await db.execute('CREATE TABLE IF NOT EXISTS vault_schema (version INTEGER NOT NULL)');
    const rows = await db.all('SELECT version FROM vault_schema');
    const version = rows.length === 0 ? 0 : Number(rows[0].version);
    if (version > 2 || version < 0 || !Number.isInteger(version)) throw new Error('Unsupported vault version');
    if (version === 0) {
      await db.execute('CREATE TABLE vault_records (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL)');
      await db.execute('INSERT INTO vault_schema (version) VALUES (?)', [1]);
    }
    if (version < 2) {
      await db.execute('CREATE TABLE vault_repositories (canonicalUrl TEXT PRIMARY KEY, recordId TEXT NOT NULL UNIQUE)');
      await db.execute('UPDATE vault_schema SET version = ?', [2]);
    }
  });
  const find = async (id: string): Promise<VaultRecord> => {
    const rows = await db.all('SELECT id, title, description, createdAt, updatedAt FROM vault_records WHERE id = ?', [id]);
    if (!rows.length) throw new Error('Vault record not found');
    return rows[0] as unknown as VaultRecord;
  };
  return {
    async previewFile(id, path) {
      vaultIdSchema.parse(id);
      const rows = await db.all('SELECT canonicalUrl FROM vault_repositories WHERE recordId = ?', [id]);
      if (!rows.length || typeof rows[0].canonicalUrl !== 'string') throw new Error('Registered repository required');
      if (!preview) throw new Error('Bounded file preview is unavailable on this device');
      return preview(rows[0].canonicalUrl, path);
    },
    async importRepository(url) {
      const identity = repositoryFromUrl(url);
      let record: VaultRecord | undefined;
      await db.transaction(async () => {
        const existing = await db.all('SELECT recordId FROM vault_repositories WHERE canonicalUrl = ?', [identity.canonicalUrl]);
        if (existing.length) throw new Error('Repository already registered');
        const id = vaultIdSchema.parse(newId());
        const time = now();
        await db.execute('INSERT INTO vault_records (id, title, description, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)',
          [id, identity.name, identity.canonicalUrl, time, time]);
        await db.execute('INSERT INTO vault_repositories (canonicalUrl, recordId) VALUES (?, ?)', [identity.canonicalUrl, id]);
        record = await find(id);
      });
      return record!;
    },
    async list() {
      return await db.all('SELECT id, title, description, createdAt, updatedAt FROM vault_records ORDER BY updatedAt DESC, id') as unknown as VaultRecord[];
    },
    async create(input) {
      const value = vaultInputSchema.parse(input);
      const id = vaultIdSchema.parse(newId());
      const time = now();
      await db.execute('INSERT INTO vault_records (id, title, description, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)', [id, value.title, value.description, time, time]);
      return find(id);
    },
    async update(id, input) {
      vaultIdSchema.parse(id);
      const value = vaultInputSchema.parse(input);
      await find(id);
      await db.execute('UPDATE vault_records SET title = ?, description = ?, updatedAt = ? WHERE id = ?', [value.title, value.description, now(), id]);
      return find(id);
    },
    async remove(id) {
      vaultIdSchema.parse(id);
      await find(id);
      await db.transaction(async () => {
        await db.execute('DELETE FROM vault_repositories WHERE recordId = ?', [id]);
        await db.execute('DELETE FROM vault_records WHERE id = ?', [id]);
      });
    }
  };
}
