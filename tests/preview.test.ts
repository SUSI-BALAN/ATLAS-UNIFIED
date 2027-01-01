import { describe, expect, it, vi } from 'vitest';
import { previewGitHubFile } from '@atlas-unified/vault';
import { MAX_PREVIEW_BYTES, previewPath } from '../packages/vault/src/preview';
import { openVault } from '@atlas-unified/vault';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import type { VaultDatabase } from '@atlas-unified/vault';

const url = 'https://github.com/example/project';
function requestWith(response: Response) {
  return vi.fn(async () => response) as unknown as typeof fetch;
}
describe('read-only GitHub preview', () => {
  it('accepts ordinary paths and dotfiles', () => {
    expect(previewPath('.github/workflows/test.yml')).toBe('.github/workflows/test.yml');
  });
  it.each(['', '../secret', '/etc/passwd', 'a/../b', 'a\\b', 'a%2fb', 'a?ref=x', 'CON', 'a//b', '..hidden'])('rejects %s', path => {
    expect(() => previewPath(path)).toThrow();
  });
  it('uses a fixed host and rejects redirects', async () => {
    const request = vi.fn(async () => new Response('hello')) as unknown as typeof fetch;
    expect(await previewGitHubFile(url, 'src/index.ts', request)).toBe('hello');
    expect(request).toHaveBeenCalledWith('https://api.github.com/repos/example/project/contents/src/index.ts',
      expect.objectContaining({ redirect: 'error', credentials: 'omit' }));
  });
  it('rejects other providers before making a request', async () => {
    const request = vi.fn() as unknown as typeof fetch;
    await expect(previewGitHubFile('https://gitlab.com/example/project', 'README.md', request)).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
  });
  it('rejects oversized, binary, invalid UTF-8 and failed responses', async () => {
    for (const response of [
      new Response('x', { headers: { 'content-length': String(MAX_PREVIEW_BYTES + 1) } }),
      new Response(new Uint8Array(MAX_PREVIEW_BYTES + 1)),
      new Response(new Uint8Array([0])),
      new Response(new Uint8Array([255])),
      new Response(null, { status: 404 })
    ]) await expect(previewGitHubFile(url, 'README.md', requestWith(response))).rejects.toThrow();
  });
  it('requires a registered identity and preserves local records', async () => {
    const db = new DatabaseSync(':memory:');
    const adapter: VaultDatabase = {
      async execute(sql, values = []) { db.prepare(sql).run(...values); },
      async all(sql, values = []) { return db.prepare(sql).all(...values); },
      async transaction(work) {
        db.exec('BEGIN');
        try { await work(); db.exec('COMMIT'); } catch (error) { db.exec('ROLLBACK'); throw error; }
      }
    };
    const preview = vi.fn(async () => 'text');
    try {
      const vault = await openVault(adapter, randomUUID, undefined, preview);
      const ordinary = await vault.create({ title: 'Notes', description: url });
      await expect(vault.previewFile(ordinary.id, 'README.md')).rejects.toThrow();
      const registered = await vault.importRepository(url);
      await expect(vault.previewFile(registered.id, 'README.md')).resolves.toBe('text');
      expect(preview).toHaveBeenCalledWith(url, 'README.md');
      await vault.remove(registered.id);
      await expect(vault.previewFile(registered.id, 'README.md')).rejects.toThrow();
    } finally { db.close(); }
  });
});
