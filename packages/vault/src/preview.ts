import { repositoryFromUrl } from '@atlas-unified/validation';
import { safeSegment } from '@atlas-unified/security';

export const MAX_PREVIEW_BYTES = 64 * 1024;

export function previewPath(input: string): string {
  if (typeof input !== 'string' || input.length > 512) throw new Error('Invalid file path');
  const parts = input.split('/');
  // Permit a leading dot for common files such as .gitignore.
  if (!parts.length || parts.length > 16 || !parts.every(part =>
    safeSegment(part.startsWith('.') ? part.slice(1) : part) && !part.startsWith('..')
  )) throw new Error('Invalid file path');
  return parts.map(encodeURIComponent).join('/');
}

// Only the fixed GitHub API host is contacted. No credentials or redirects are used.
export async function previewGitHubFile(url: string, path: string, request: typeof fetch = fetch): Promise<string> {
  const repo = repositoryFromUrl(url);
  if (repo.provider !== 'github') throw new Error('Preview supports public GitHub repositories only');
  const file = previewPath(path);
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(repo.namespace)}/${encodeURIComponent(repo.name)}/contents/${file}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await request(endpoint, {
      headers: { Accept: 'application/vnd.github.raw+json' },
      redirect: 'error', credentials: 'omit', signal: controller.signal
    });
    if (!response.ok) throw new Error('GitHub could not provide this file');
    const length = response.headers.get('content-length');
    if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_PREVIEW_BYTES)) {
      controller.abort();
      throw new Error('File exceeds preview limit');
    }
    if (!response.body || typeof response.body.getReader !== 'function') {
      controller.abort();
      throw new Error('Bounded file preview is unavailable on this device');
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_PREVIEW_BYTES) {
          controller.abort();
          throw new Error('File exceeds preview limit');
        }
        chunks.push(value);
      }
    } finally { await reader.cancel().catch(() => undefined); }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    if (bytes.includes(0)) throw new Error('Binary files cannot be previewed');
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } finally { clearTimeout(timer); }
}
