import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { DesktopBridge, Theme } from '@atlas-unified/contracts';
import './style.css';
import { Vault } from './Vault';
declare global { interface Window { atlas?: DesktopBridge } }
const pages = ['Dashboard','Research','Vault','Settings'] as const;
function App() {
  const [page,setPage] = useState<typeof pages[number]>('Dashboard');
  const [theme,setTheme] = useState<Theme>('dark');
  const [error,setError] = useState('');
  useEffect(() => { window.atlas?.getTheme().then(setTheme).catch(() => setError('Could not read preferences.')); },[]);
  useEffect(() => { document.documentElement.dataset.theme = theme; },[theme]);
  async function changeTheme(next: Theme) {
    try { setTheme(window.atlas ? await window.atlas.setTheme(next) : next); }
    catch { setError('Could not save theme. Please retry.'); }
  }
  return <div className="shell"><aside><div className="brand">A<span>ATLAS<br/><small>UNIFIED</small></span></div><p className="eyebrow">YOUR WORKSPACE</p><nav aria-label="Main navigation">{pages.map(item => <button key={item} aria-current={page === item ? 'page' : undefined} onClick={() => setPage(item)}>{item}</button>)}</nav><footer>Stage 1 · Development<br/>Local foundation</footer></aside><main><header><span>Workspace / {page}</span><span className="badge">Offline ready shell</span></header>{error && <p role="alert">{error}</p>}<section><p className="eyebrow">ATLAS UNIFIED</p><h1>{page === 'Dashboard' ? 'A clear place to begin.' : page}</h1>{page === 'Dashboard' ? <><p className="lead">One workspace for discovery and local source exploration.</p><div className="cards"><article><span className="number">01</span><h2>Explore with context</h2><p>Research integration is planned. No online service is connected.</p><button onClick={() => setPage('Research')}>View research status →</button></article><article><span className="number">02</span><h2>Keep work close</h2><p>The local vault will hold your chosen repositories. No folders have been imported.</p><button onClick={() => setPage('Vault')}>View vault status →</button></article></div><div className="notice"><h2>Your foundation is local</h2><p>Navigation and appearance work without a backend. Downloads, sync and AI are unavailable in this stage.</p></div></> : page === 'Settings' ? <><p className="lead">Make this workspace feel like yours.</p><article><h2>Appearance</h2><div role="group" aria-label="Theme">{(['dark','light'] as const).map(t => <button key={t} aria-pressed={theme === t} onClick={() => void changeTheme(t)}>{t === 'dark' ? 'Dark' : 'Light'}</button>)}</div><p>Desktop preferences are saved in the separate development profile.</p></article><div className="notice"><h2>Connections</h2><p>Research API, cloud sync and AI: disabled.</p></div></> : page === 'Vault' ? <Vault repository={window.atlas?.vault}/> : <article><h2>{page === 'Research' ? 'Research is not connected yet' : 'Your vault starts here'}</h2><p>{page === 'Research' ? 'Live search needs a separately reviewed API and authentication design.' : 'Repository import, downloads and database storage are not available in Stage 1.'}</p><p>Existing repositories and application data remain separate.</p></article>}</section></main></div>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
