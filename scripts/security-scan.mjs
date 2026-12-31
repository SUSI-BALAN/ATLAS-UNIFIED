import { readdir, readFile } from 'node:fs/promises';
const findings = [];
async function scan(dir) {
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const file = `${dir}/${entry.name}`;
    if (['node_modules','dist','dist-electron','.expo'].includes(entry.name)) continue;
    if (entry.isDirectory()) { await scan(file); continue; }
    const text = await readFile(file,'utf8');
    if (/mongodb(?:\+srv)?:\/\/|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:ghp|github_pat)_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}/.test(text)) findings.push(file);
  }
}
for (const dir of ['apps','packages']) await scan(dir);
if (findings.length) { console.error('Potential credentials in:',findings); process.exitCode=1; }
else console.log('PASS: application/package source credential-pattern scan (limited patterns; not a full secret audit).');
