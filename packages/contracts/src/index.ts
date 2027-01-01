export type Theme = 'dark' | 'light';
export type Provider = 'github' | 'gitlab' | 'codeberg';
export interface RepositoryIdentity {
  schemaVersion: 1; provider: Provider; host: string; externalId: string | null;
  namespace: string; name: string; canonicalUrl: string; cloneUrl: string | null;
}
export type Result<T> = { ok: true; value: T } | { ok: false; error: { code: 'UNAVAILABLE' | 'INVALID_INPUT'; message: string } };
export interface ResearchClient { search(query: string): Promise<Result<RepositoryIdentity[]>> }
export interface DownloadJob {
  id: string; mode: 'snapshot' | 'full' | 'mirror';
  status: 'queued' | 'running' | 'complete' | 'partial' | 'failed' | 'cancelled';
  resolvedCommit: string | null; limitations: string[];
}
export interface AppInfo { name: 'ATLAS UNIFIED'; version: string; profile: 'development'; api: 'disabled' }
export interface DesktopBridge {
  getInfo(): Promise<AppInfo>;
  getTheme(): Promise<Theme>;
  setTheme(theme: Theme): Promise<Theme>;
  vault: VaultRepository;
}
export interface VaultRecord { id: string; title: string; description: string; createdAt: string; updatedAt: string }
export interface VaultInput { title: string; description: string }
export interface VaultRepository {
  list(): Promise<VaultRecord[]>;
  create(input: VaultInput): Promise<VaultRecord>;
  update(id: string, input: VaultInput): Promise<VaultRecord>;
  remove(id: string): Promise<void>;
  importRepository(url: string): Promise<VaultRecord>;
  previewFile(id: string, path: string): Promise<string>;
}
