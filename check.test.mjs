import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkNames} from './check.mjs';

const cli = fileURLToPath(new URL('check.mjs',import.meta.url));
const row = (name, source='fixture') => ({name,source});
test('rejects Windows input path as an output basename', () => {
  const source=String.raw`D:\bench\exports\conversation.json`;
  const result=checkNames([row(source.split('/').pop()+'.shimmer.trace.json',source)],'windows');
  assert.equal(result[0].problem,'not-a-filename-for-target');
  assert.deepEqual(checkNames([row(path.win32.basename(source)+'.shimmer.trace.json',source)],'windows'),[]);
});
test('keeps valid Windows JSON artifact names', () => {
  assert.deepEqual(checkNames([row('conversation.json.shimmer.trace.json'),row('run 2.webm')],'windows'),[]);
});
test('accepts backslashes literally on POSIX', () => {
  assert.deepEqual(checkNames([row('file\\name')],'posix'),[]);
});
test('reports case-insensitive collisions on Windows only', () => {
  const rows=[row('trace.json','input-a'),row('TRACE.json','input-b')];
  assert.equal(checkNames(rows,'windows')[0].firstIndex,0);
  assert.deepEqual(checkNames(rows,'posix'),[]);
});
test('reports duplicate output names from different roots', () => {
  const rows=[row('same.json','one'),row('same.json','two')];
  assert.equal(checkNames(rows,'posix')[0].problem,'duplicate');
});
test('rejects Windows reserved names and trailing spaces or dots', () => {
  const rows=['NUL.txt','LPT¹.log','com3 .txt','file.','file '].map(n=>row(n));
  assert.equal(checkNames(rows,'windows').length, rows.length);
});
test('CLI reports 0/1/2 and leaves inventory untouched', () => {
  const dir=fs.mkdtempSync(path.join(process.cwd(),'artifact-check-'));
  const file=path.join(dir,'input.json');
  try {
    for (const [body,code] of [['[{"source":"fixture","name":"ok.json"}]',0],['[{"source":"fixture","name":"dir/out.json"}]',1],['{}',2]]) {
      fs.writeFileSync(file,body);
      const r=spawnSync(process.execPath,[cli,'windows',file],{encoding:'utf8'});
      assert.equal(r.status,code,r.stderr);
      assert.equal(fs.readFileSync(file,'utf8'),body);
    }
  } finally {fs.unlinkSync(file); fs.rmdirSync(dir);}
});

test('validates Markdown export names for all documented Windows device stems', () => {
  const reserved = ['CON','PRN','AUX','NUL',
    ...Array.from({length:9}, (_,i)=>'COM'+(i+1)),
    ...Array.from({length:9}, (_,i)=>'LPT'+(i+1))];
  const rows=reserved.map((name,i)=>row((i%2?name.toLowerCase():name)+'.md', 'title-'+i));
  const controls=['COM0.md','COM10.md','console.md','nulled.md','a.nul.md','CONversation.md'].map(n=>row(n));
  assert.equal(checkNames(rows,'windows').length,22);
  assert.deepEqual(checkNames(controls,'windows'),[]);
  assert.deepEqual(checkNames(rows,'posix'),[]);
});
