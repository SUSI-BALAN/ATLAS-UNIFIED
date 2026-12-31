// Read-only inspection of project inputs; writes only new Stage 1.1 evidence.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const output = 'docs/testing/stage-1.1';
fs.mkdirSync(output, { recursive: true });
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function measure(dir) {
  if (!fs.existsSync(dir)) return { path: dir, exists: false };
  const result = { path: dir, bytes: 0, files: 0, linksSkipped: 0 };
  function walk(folder) {
    for (const item of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, item.name);
      if (item.isSymbolicLink()) result.linksSkipped++;
      else if (item.isDirectory()) walk(file);
      else { result.bytes += fs.statSync(file).size; result.files++; }
    }
  }
  walk(dir);
  return result;
}
const lock = json('package-lock.json');
const manifestPaths = ['package.json'];
for (const parent of ['apps', 'packages']) for (const name of fs.readdirSync(parent)) {
  const file = `${parent}/${name}/package.json`;
  if (fs.existsSync(file)) manifestPaths.push(file);
}
const consistency = [];
const normalized = value => JSON.stringify(Object.entries(value ?? {}).sort(([a], [b]) => a.localeCompare(b)));
for (const file of manifestPaths) {
  const manifest = json(file);
  const key = file === 'package.json' ? '' : path.posix.dirname(file);
  const locked = lock.packages[key];
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    if (normalized(manifest[field]) !== normalized(locked?.[field])) consistency.push(`${file}: ${field} mismatch`);
  }
  if (manifest.version !== locked?.version) consistency.push(`${file}: version mismatch`);
}
const audit = json(`${output}/npm-audit.json`);
const findings = Object.entries(audit.vulnerabilities ?? {}).map(([name, finding]) => ({
  name, severity: finding.severity, direct: finding.isDirect, affectedRange: finding.range,
  via: finding.via, fix: finding.fixAvailable,
  locked: finding.nodes.map(location => ({ location, version: lock.packages[location]?.version, developmentOnly: lock.packages[location]?.dev === true, installedManifestPresent: fs.existsSync(`${location}/package.json`) }))
}));
const roots = ['C:/', 'D:/'].map(root => {
  const stat = fs.statfsSync(root);
  return { root, totalBytes: stat.blocks * stat.bsize, availableBytes: stat.bavail * stat.bsize };
});
const evidence = {
  capturedAt: new Date().toISOString(), roots,
  environment: { temp: process.env.TEMP, tmp: process.env.TMP, androidHome: process.env.ANDROID_HOME ?? null, androidSdkRoot: process.env.ANDROID_SDK_ROOT ?? null },
  directories: ['node_modules', '.npm-cache', 'apps/desktop/node_modules', 'apps/mobile/node_modules', 'apps/desktop/dist', 'apps/desktop/dist-electron', 'apps/mobile/dist', '.local'].map(measure),
  originalInstallLogPresent: fs.existsSync('.npm-cache/_logs/2026-10-22T07_09_25_014Z-debug-0.log'),
  lockfileVersion: lock.lockfileVersion, consistencyErrors: consistency,
  protectedInputHashes: [...manifestPaths, 'package-lock.json', '.npmrc'].map(file => ({ file, sha256: hash(file) })),
  installScriptPackages: Object.entries(lock.packages).filter(([, value]) => value.hasInstallScript).map(([location, value]) => ({ location, version: value.version })),
  auditSummary: audit.metadata?.vulnerabilities, findings
};
fs.writeFileSync(`${output}/inspection.json`, JSON.stringify(evidence, null, 2) + '\n');
const rows = findings.map(f => `| ${f.name} | ${f.locked.map(v => v.version).join(', ')} | ${f.direct ? 'Direct mobile' : 'Transitive'} | ${f.affectedRange.replaceAll('|', '\\|')} | ${f.via.map(v => typeof v === 'string' ? v : v.url.split('/').pop()).join(', ')} |`);
fs.writeFileSync(`${output}/vulnerability-table.md`, '| Package | Locked version | Relationship | Audit affected range | Via / advisory |\n|---|---|---|---|---|\n' + rows.join('\n') + '\n');
console.log(JSON.stringify({ consistencyErrors: consistency, findings: findings.length, summary: audit.metadata?.vulnerabilities }, null, 2));
if (consistency.length) process.exitCode = 1;
