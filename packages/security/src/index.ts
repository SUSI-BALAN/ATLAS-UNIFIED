const hosts = new Set(['github.com', 'gitlab.com', 'codeberg.org']);
export function safeSegment(value: string): boolean {
  return /^[a-zA-Z0-9_-][a-zA-Z0-9._-]{0,99}$/.test(value)
    && !/[. ]$/.test(value)
    && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(value);
}
export function approvedRepositoryUrl(input: string): boolean {
  if (input.length > 2048 || /[%\\\s]/.test(input)) return false;
  try {
    const url = new URL(input);
    // Inspect authority before URL normalization (including an explicit :443).
    if (!/^https:\/\/(github\.com|gitlab\.com|codeberg\.org)\//.test(input)) return false;
    const parts = url.pathname.slice(1).split('/');
    return url.protocol === 'https:' && hosts.has(url.hostname) && !url.username && !url.password
      && !url.port && !url.search && !url.hash && parts.length >= 2
      && input === `https://${url.hostname}/${parts.join('/')}` && parts.every(safeSegment);
  } catch { return false; }
}
export function trustedSender(senderId: number, windowId: number, isMainFrame: boolean, url: string): boolean {
  return senderId === windowId && isMainFrame && url === 'atlas://app/index.html';
}
