import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export function checkNames(rows, target) {
  if (!['windows', 'posix'].includes(target) || !Array.isArray(rows) || rows.length === 0 ||
      rows.some(row => !row || typeof row.source !== 'string' || typeof row.name !== 'string')) {
    throw new Error('expected a nonempty JSON array of {source, name} and target windows or posix');
  }
  const seen = new Map(), findings = [];
  for (const [n, row] of rows.entries()) {
    const {name, source} = row;
    const invalid = !name.trim() || name === '.' || name === '..' || /[\/\x00-\x1f]/.test(name)
      || (target === 'windows' && (
          /[\\<>:"|?*]|[. ]$/.test(name)
          || /^(CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³]) *([.]|$)/i.test(name)
        ));
    if (invalid) {
      findings.push({index:n, source, name, problem:'not-a-filename-for-target'});
      continue;
    }
    const key = target === 'windows' ? name.toLowerCase() : name;
    if (seen.has(key)) findings.push({index:n, source, name, problem:'duplicate', firstIndex:seen.get(key)});
    else seen.set(key, n);
  }
  return findings;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , target, inventory, ...extra] = process.argv;
    if (!inventory || extra.length) throw new Error('Usage: node check.mjs windows|posix inventory.json');
    const findings = checkNames(JSON.parse(fs.readFileSync(inventory,'utf8').replace(/^\uFEFF/,'')), target);
    console.log(JSON.stringify({target, findings}, null, 2));
    process.exitCode = findings.length ? 1 : 0;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
