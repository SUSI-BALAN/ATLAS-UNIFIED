import { useEffect, useState } from 'react';
import { Alert, Button, Text, TextInput, View } from 'react-native';
import type { VaultRecord, VaultRepository } from '@atlas-unified/contracts';
import { mobileVault } from './vault-storage';

export function Vault({ color }: { color: { text: string; surface: string; accent: string } }) {
  const [repository, setRepository] = useState<VaultRepository>();
  const [records, setRecords] = useState<VaultRecord[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  useEffect(() => {
    let active = true;
    mobileVault().then(async repo => {
      const rows = await repo.list();
      if (active) { setRepository(repo); setRecords(rows); }
    }).catch(() => { if (active) setError('Could not open the local vault.'); });
    return () => { active = false; };
  }, []);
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
  function remove(id: string) {
    Alert.alert('Delete record?', 'This removes the local record.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        if (!repository || busy) return;
        setBusy(true); setError('');
        repository.remove(id).then(() => repository.list()).then(rows => {
          setRecords(rows);
          if (editing === id) { setEditing(null); setTitle(''); setDescription(''); }
        }).catch(() => setError('Could not delete the record.')).finally(() => setBusy(false));
      }}
    ]);
  }
  return <View style={{gap: 12}}>
    <Text style={{color: color.text}}>Local records on this device only</Text>
    {!!error && <Text accessibilityRole="alert" style={{color: color.text}}>{error}</Text>}
    <Text style={{color: color.text}}>Register a repository link. File preview is currently available on desktop only.</Text>
    <TextInput accessibilityLabel="Repository URL" placeholder="https://github.com/owner/repo" autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={2048} value={url} onChangeText={setUrl} style={{color: color.text, borderWidth: 1, borderColor: color.accent, padding: 10}}/>
    <Button title="Register repository link" disabled={!repository || busy} onPress={() => {
      if (!repository || busy) return;
      setBusy(true); setError('');
      repository.importRepository(url).then(() => repository.list()).then(rows => {
        setRecords(rows); setUrl('');
      }).catch(() => setError('Could not register the repository. Check the URL or whether it is already registered.'))
        .finally(() => setBusy(false));
    }}/>
    <TextInput accessibilityLabel="Title" placeholder="Title" placeholderTextColor={color.accent} maxLength={120} value={title} onChangeText={setTitle} style={{color: color.text, borderWidth: 1, borderColor: color.accent, padding: 10}}/>
    <TextInput accessibilityLabel="Description" placeholder="Description" placeholderTextColor={color.accent} maxLength={2000} value={description} onChangeText={setDescription} multiline style={{color: color.text, borderWidth: 1, borderColor: color.accent, padding: 10}}/>
    <Button title={editing ? 'Save changes' : 'Create record'} disabled={!repository || busy} onPress={() => void save()}/>
    {editing && <Button title="Cancel" onPress={() => { setEditing(null); setTitle(''); setDescription(''); }}/>}
    {!records.length && <Text style={{color: color.text}}>No records yet.</Text>}
    {records.map(record => <View key={record.id} style={{gap: 8}}>
      <Text style={{color: color.text, fontWeight: '600'}}>{record.title}</Text>
      <Text style={{color: color.text}}>{record.description}</Text>
      <Button title="Edit" disabled={busy} onPress={() => { setEditing(record.id); setTitle(record.title); setDescription(record.description); }}/>
      <Button title="Delete" disabled={busy} onPress={() => remove(record.id)}/>
    </View>)}
  </View>;
}
