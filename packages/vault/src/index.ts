import type { VaultRecord, VaultRepository } from '@atlas-unified/contracts';
import { vaultIdSchema, vaultInputSchema } from '@atlas-unified/validation';

type Parameter = string | number | null;
export interface VaultDatabase {
  execute(sql: string, parameters?: Parameter[]): Promise<void>;
  all(sql: string, parameters?: Parameter[]): Promise<Record<string, unknown>[]>;
  transaction(work: () => Promise<void>): Promise<void>;
}

// All SQL is application owned. User values are passed as bound parameters.
export async function openVault(db: VaultDatabase, newId: () => string, now = () => new Date().toISOString()): Promise<VaultRepository> {
  await db.transaction(async () => {
    await db.execute('CREATE TABLE IF NOT EXISTS vault_schema (version INTEGER NOT NULL)');
    const rows = await db.all('SELECT version FROM vault_schema');
    const version = rows.length === 0 ? 0 : Number(rows[0].version);
    if (version > 1 || version < 0 || !Number.isInteger(version)) throw new Error('Unsupported vault version');
    if (version === 0) {
      await db.execute('CREATE TABLE vault_records (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL)');
      await db.execute('INSERT INTO vault_schema (version) VALUES (?)', [1]);
    }
  });
  const find = async (id: string): Promise<VaultRecord> => {
    const rows = await db.all('SELECT id, title, description, createdAt, updatedAt FROM vault_records WHERE id = ?', [id]);
    if (!rows.length) throw new Error('Vault record not found');
    return rows[0] as unknown as VaultRecord;
  };
  return {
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
      await db.execute('DELETE FROM vault_records WHERE id = ?', [id]);
    }
  };
}
