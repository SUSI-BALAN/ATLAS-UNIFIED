import { useEffect, useState } from 'react';
import type { VaultRecord, VaultRepository } from '@atlas-unified/contracts';

export function Vault({ repository }: { repository?: VaultRepository }) {
  const [records, setRecords] = useState<VaultRecord[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [file, setFile] = useState('README.md');
  const [content, setContent] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    repository?.list().then(rows => { if (active) setRecords(rows); }).catch(() => { if (active) setError('Could not load the vault.'); });
    return () => { active = false; };
  }, [repository]);
  async function save() {
    if (!repository || busy) return;
    setBusy(true); setError('');
    try {
      if (editing) await repository.update(editing, { title, description });
      else await repository.create({ title, description });
      setRecords(await repository.list());
      setTitle(''); setDescription(''); setEditing(null);
    } catch { setError('Could not save. Enter a title of up to 120 characters.'); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!repository || busy) return;
    setBusy(true); setError('');
    try {
      await repository.remove(id);
      if (previewId === id) { setPreviewId(null); setContent(null); }
      setRecords(await repository.list());
      if (editing === id) { setEditing(null); setTitle(''); setDescription(''); }
    } catch { setError('Could not delete the record.'); }
    finally { setBusy(false); }
  }
  if (!repository) return <p role="alert">Vault requires the desktop application.</p>;
  return <article><h2>Local records</h2><p>Stored on this device only.</p>
    {error && <p role="alert">{error}</p>}
    <form onSubmit={event => {
      event.preventDefault();
      if (busy) return;
      setBusy(true); setError('');
      repository.importRepository(url).then(() => repository.list()).then(rows => {
        setRecords(rows); setUrl('');
      }).catch(() => setError('Could not register the repository. Check the URL or whether it is already registered.'))
        .finally(() => setBusy(false));
    }}>
      <p><label>Repository URL <input type="url" required maxLength={2048} value={url} onChange={e => setUrl(e.target.value)}/></label></p>
      <button disabled={busy} type="submit">Register repository link</button>
      <p>Only the link is saved. Source files are not downloaded.</p>
    </form>
    <form onSubmit={event => { event.preventDefault(); void save(); }}>
      <p><label>Title <input required maxLength={120} value={title} onChange={e => setTitle(e.target.value)}/></label></p>
      <p><label>Description <textarea maxLength={2000} value={description} onChange={e => setDescription(e.target.value)}/></label></p>
      <button disabled={busy} type="submit">{editing ? 'Save changes' : 'Create record'}</button>
      {editing && <button type="button" onClick={() => { setEditing(null); setTitle(''); setDescription(''); }}>Cancel</button>}
    </form>
    {records.length === 0 && <p>No records yet.</p>}
    {records.map(record => <div key={record.id}><h3>{record.title}</h3><p>{record.description}</p>
      <button disabled={busy} onClick={() => { setPreviewId(record.id); setContent(null); setError(''); setFile('README.md'); }}>Preview GitHub file</button>
      {previewId === record.id && <form onSubmit={event => {
        event.preventDefault();
        if (busy) return;
        setBusy(true); setError(''); setContent(null);
        repository.previewFile(record.id, file).then(setContent)
          .catch(() => setError('Preview failed. Use a registered public GitHub repository and a text file up to 64 KiB.'))
          .finally(() => setBusy(false));
      }}>
        <p><label>Repository file path <input required maxLength={512} value={file} onChange={e => { setFile(e.target.value); setContent(null); }}/></label></p>
        <button disabled={busy} type="submit">Load read-only preview</button>
        <button type="button" disabled={busy} onClick={() => { setPreviewId(null); setContent(null); }}>Close preview</button>
        {content !== null && <pre style={{whiteSpace:'pre-wrap', overflowWrap:'anywhere'}}>{content}</pre>}
      </form>}
      <button disabled={busy} onClick={() => { setEditing(record.id); setTitle(record.title); setDescription(record.description); }}>Edit</button>
      {deleting === record.id ? <><span>Delete this record?</span>
        <button disabled={busy} onClick={() => { setDeleting(null); void remove(record.id); }}>Confirm delete</button>
        <button onClick={() => setDeleting(null)}>Cancel</button></> :
        <button disabled={busy} onClick={() => setDeleting(record.id)}>Delete</button>}</div>)}
  </article>;
}
