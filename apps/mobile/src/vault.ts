import * as SQLite from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { openVault, type VaultDatabase } from '@atlas-unified/vault';
import type { VaultRepository } from '@atlas-unified/contracts';

let pending: Promise<VaultRepository> | undefined;
export function mobileVault(): Promise<VaultRepository> {
  if (!pending) pending = initialize().catch(error => { pending = undefined; throw error; });
  return pending;
}
async function initialize() {
  const connection = await SQLite.openDatabaseAsync('atlas-local-vault.db');
  const db: VaultDatabase = {
    async execute(sql, parameters = []) { await connection.runAsync(sql, parameters); },
    async all(sql, parameters = []) { return connection.getAllAsync<Record<string, unknown>>(sql, parameters); },
    async transaction(work) { await connection.withTransactionAsync(work); }
  };
  try { return await openVault(db, randomUUID); }
  catch (error) { await connection.closeAsync(); throw error; }
}
