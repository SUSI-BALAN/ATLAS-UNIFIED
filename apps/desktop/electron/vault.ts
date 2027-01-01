import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { lstatSync } from 'node:fs';
import { openVault, previewGitHubFile, type VaultDatabase } from '@atlas-unified/vault';
import path from 'node:path';

export async function openDesktopVault(profile: string) {
  const file = path.join(profile, 'vault.sqlite');
  try {
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Invalid vault file');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const database = new DatabaseSync(file);
  const db: VaultDatabase = {
    async execute(sql, parameters = []) { database.prepare(sql).run(...parameters); },
    async all(sql, parameters = []) { return database.prepare(sql).all(...parameters); },
    async transaction(work) {
      database.exec('BEGIN IMMEDIATE');
      try { await work(); database.exec('COMMIT'); }
      catch (error) { database.exec('ROLLBACK'); throw error; }
    }
  };
  try {
    const vault = await openVault(db, randomUUID, undefined, previewGitHubFile);
    return { vault, close: () => database.close() };
  } catch (error) { database.close(); throw error; }
}
