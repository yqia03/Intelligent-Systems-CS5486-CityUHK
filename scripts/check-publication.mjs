import assert from 'node:assert/strict';
import { root, fs, path, json, sha } from './lib.mjs';

async function files(directory) {
  const entries = await fs.readdir(path.join(root, directory), { withFileTypes: true });
  const groups = await Promise.all(entries.map(entry => {
    const name = `${directory}/${entry.name}`;
    assert(!entry.isSymbolicLink(), `Publication must not contain symlinks: ${name}`);
    return entry.isDirectory() ? files(name) : [name];
  }));
  return groups.flat();
}

const catalog = await json('materials/catalog.json');
const resources = ['materials', 'Lecture', 'Tutorials', 'Review', 'References'];
const materialFiles = (await Promise.all(resources.map(files))).flat();
const catalogPaths = catalog.files.map(entry => entry.path);
assert.equal(new Set(catalogPaths).size, catalogPaths.length, 'Duplicate material catalog entries');
// Exclude only the known repository guides. No unlisted course material may enter the tree.
const guides = new Set([
  'materials/catalog.json', 'Lecture/README.md', 'Review/README.md', 'Tutorials/README.md',
  'References/README.md', 'References/maintenance.md',
  ...Array.from({length: 12}, (_, i) => 'Lecture/'+String(i+1).padStart(2,'0')+'/README.md'),
]);
assert.deepEqual(materialFiles.filter(name => !guides.has(name)).sort(), [...catalogPaths].sort(), 'Every original material must be catalogued');
for (const entry of catalog.files) {
  assert(resources.some(dir => entry.path.startsWith(dir+'/')) && !entry.path.split('/').includes('..'), 'Unsafe catalog path');
  const bytes = await fs.readFile(path.join(root, entry.path));
  assert.equal(bytes.length, entry.bytes, `Material size changed: ${entry.path}`);
  assert.equal(sha(bytes), entry.sha256, `Material checksum changed: ${entry.path}`);
}

const assignmentFiles = (await files('Assignment')).filter(name => name !== 'Assignment/README.md');
const entries = await json('source/assignments/files.json');
assert.equal(new Set(entries.map(entry => entry.download)).size, entries.length);
assert.deepEqual([...assignmentFiles].sort(), entries.map(entry => entry.source).sort());
for (const entry of entries) {
  assert.equal(sha(await fs.readFile(path.join(root, entry.source))),entry.sha256);
  assert.equal(sha(await fs.readFile(path.join(root, 'dist/assignments/files',entry.download))),entry.sha256);
}
assert.deepEqual(assignmentFiles.filter(name => name.startsWith('Assignment/03/')).sort(), [
  'Assignment/03/assignment-03-brief.png',
], 'Assignment 3 is unfinished: publish only its original brief');
for (const name of [
  'Assignment/01/solution/assignment-1-report.pdf',
  'Assignment/02/solution/assignment-2-report.pdf',
  'Assignment/02/solution/assignment-2-report.md',
  'Assignment/02/code/run_assignment2.m',
  'Assignment/02/data/comparison.csv',
  'Assignment/02/data/training_samples.csv',
  'Assignment/02/data/results.mat',
]) assert(assignmentFiles.includes(name), `Missing publication artifact: ${name}`);

for (const name of [...materialFiles, ...assignmentFiles]) {
  assert(!/(?:^|\/)\.DS_Store$|(?:^|\/)\.env(?:\.|$)|(?:^|\/)\.git\//.test(name), `Private/system file: ${name}`);
  if (!/\.(?:md|txt|json|html|tex|m|csv|py|sh)$/i.test(name)) continue;
  const content = await fs.readFile(path.join(root, name), 'utf8');
  assert(!/\/Users\/[^/\s]+\/|file:\/\/|\/private\/(?:tmp|var)\//i.test(content), `Personal local path in ${name}`);
  assert(!/-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}/.test(content), `Credential pattern in ${name}`);
  if (name.startsWith('Assignment/')) assert(!/\*\*(?:EID|Name|Student ID):?\*\*\s*\S/i.test(content), `Identity field in ${name}`);
}
console.log(`Publication checks passed: ${catalog.files.length} catalogued materials, ${assignmentFiles.length} assignment files; Assignment 3 brief only.`);
