const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { createAuditService } = require('../services/auditService');

const input = i => ({event:'settings.change',phase:'result',outcome:['success','failure','warning','attempt','interrupted'][i%5],actorId:'synthetic-admin',requestId:'synthetic_'+i});
const hashes = items => items.map(item => item.hash);
async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'edoku-audit-page-'));
  t.after(() => fs.rm(root,{recursive:true,force:true}));
  return {root,audit:createAuditService(root,{maxFileBytes:4096})};
}
async function files(root) {
  const result={};
  async function walk(folder) {
    for (const entry of await fs.readdir(folder,{withFileTypes:true})) {
      const file=path.join(folder,entry.name),key=path.relative(root,file);
      if(entry.isDirectory())await walk(file);
      else {const stat=await fs.stat(file,{bigint:true});result[key]={sha256:crypto.createHash('sha256').update(await fs.readFile(file)).digest('hex'),mode:String(stat.mode),bytes:String(stat.size),mtime:String(stat.mtimeNs),ctime:String(stat.ctimeNs)};}
    }
  }
  await walk(root);return result;
}

test('Leere Seiten und ungültige Limits/Cursor erzeugen keine Dateien',async t=>{
  const {root,audit}=await fixture(t);
  assert.deepEqual(await audit.readPage(),{items:[],total:0,start:0,end:0,hasOlder:false,hasNewer:false});
  for(const limit of [0,101,-1,1.5,'50',null,Infinity,NaN])await assert.rejects(audit.readPage({limit}),{status:400,code:'AUDIT_PAGE_INVALID'});
  for(const options of [null,[],{match:'all'}])await assert.rejects(audit.readPage(options),{status:400,code:'AUDIT_PAGE_INVALID'});
  for(const options of [{before:''},{after:null},{before:'f'.repeat(63)},{after:'F'.repeat(64)},{before:'a'.repeat(64),after:'b'.repeat(64)},{before:'f'.repeat(64)},{after:'f'.repeat(64)}])await assert.rejects(audit.readPage(options),{status:400,code:'AUDIT_CURSOR_INVALID'});
  assert.deepEqual(await fs.readdir(root),[]);
});

test('Seiten prüfen echte Rotationen vollständig, navigieren exklusiv und behalten zwischenzeitliche Anhänge stabil',async t=>{
  const {root,audit}=await fixture(t);
  await Promise.all(Array.from({length:253},(_,i)=>audit.append(input(i))));
  assert.ok((await fs.readdir(path.join(root,'storage/audit/archive'))).length>2);
  const expected=(await audit.read()).reverse();
  const originalFiles=await files(root);
  await t.test('Erste Seite, alle älteren Seiten und Rücksprung decken über200Originale ohne Doppelungen ab',async()=>{
    const first=await audit.readPage();
    assert.deepEqual(hashes(first.items),hashes(expected.slice(0,50)));
    assert.deepEqual([first.total,first.start,first.end,first.hasOlder,first.hasNewer],[253,1,50,true,false]);
    const all=[...first.items];let page=first;
    while(page.hasOlder){page=await audit.readPage({before:page.items.at(-1).hash});all.push(...page.items);}
    assert.deepEqual(hashes(all),hashes(expected));assert.equal(new Set(hashes(all)).size,253);
    assert.deepEqual([page.start,page.end,page.hasOlder,page.hasNewer],[251,253,false,true]);
    const older=await audit.readPage({before:first.items.at(-1).hash});
    const newer=await audit.readPage({after:older.items[0].hash});
    assert.deepEqual(hashes(newer.items),hashes(first.items));
    const beyondOld=await audit.readPage({before:expected.at(-1).hash});
    assert.deepEqual([beyondOld.items.length,beyondOld.start,beyondOld.end,beyondOld.hasOlder,beyondOld.hasNewer],[0,0,0,false,true]);
    const beyondNew=await audit.readPage({after:expected[0].hash});
    assert.deepEqual([beyondNew.items.length,beyondNew.start,beyondNew.end,beyondNew.hasOlder,beyondNew.hasNewer],[0,0,0,true,false]);
  });
  await t.test('Filter zählen alle Treffer und Cursor funktionieren auch an nicht passenden Originalen',async()=>{
    const match=record=>['failure','interrupted'].includes(record.outcome);
    const selected=expected.filter(match),first=await audit.readPage({limit:7,match});
    assert.deepEqual(hashes(first.items),hashes(selected.slice(0,7)));assert.equal(first.total,selected.length);
    const next=await audit.readPage({limit:7,before:first.items.at(-1).hash,match});
    assert.deepEqual(hashes(next.items),hashes(selected.slice(7,14)));assert.deepEqual([next.start,next.end],[8,14]);
    const anchorIndex=expected.findIndex((record,index)=>index>40&&!match(record));
    const anchor=expected[anchorIndex];
    const before=await audit.readPage({limit:9,before:anchor.hash,match});
    const after=await audit.readPage({limit:9,after:anchor.hash,match});
    assert.deepEqual(hashes(before.items),hashes(expected.slice(anchorIndex+1).filter(match).slice(0,9)));
    assert.deepEqual(hashes(after.items),hashes(expected.slice(0,anchorIndex).filter(match).slice(-9)));
    assert.equal(before.start,selected.findIndex(record=>record.hash===before.items[0].hash)+1);
    assert.equal(after.end,selected.findIndex(record=>record.hash===after.items.at(-1).hash)+1);
    const empty=await audit.readPage({match:()=>false});assert.deepEqual([empty.total,empty.start,empty.end,empty.hasOlder,empty.hasNewer],[0,0,0,false,false]);
  });
  assert.deepEqual(await files(root),originalFiles);
  await t.test('Neue Einträge zwischen Seiten verändern den Offset, aber nicht die benachbarte Hash-Auswahl',async()=>{
    const first=await audit.readPage();
    await audit.append(input(253));await audit.append(input(254));await audit.append(input(255));
    const older=await audit.readPage({before:first.items.at(-1).hash});
    assert.deepEqual(hashes(older.items),hashes(expected.slice(50,100)));assert.deepEqual([older.total,older.start,older.end],[256,54,103]);
    const adjacent=await audit.readPage({after:older.items[0].hash});
    assert.deepEqual(hashes(adjacent.items),hashes(first.items));assert.deepEqual([adjacent.start,adjacent.end,adjacent.hasNewer],[4,53,true]);
    const latest=await audit.readPage({after:adjacent.items[0].hash});
    assert.equal(latest.items.length,3);assert.deepEqual(latest.items.map(record=>record.requestId),['synthetic_255','synthetic_254','synthetic_253']);
    assert.equal(latest.hasNewer,false);
  });
  await t.test('Lesen wird mit Schreiben serialisiert; ungültiger Cursor unterbricht spätere gültige Aufträge nicht',async()=>{
    const first=audit.append(input(256)),page=audit.readPage({limit:1}),last=audit.append(input(257));
    await Promise.all([first,last]);assert.equal((await page).items[0].requestId,'synthetic_256');
    assert.equal((await audit.readPage({limit:1})).items[0].requestId,'synthetic_257');
    await assert.rejects(audit.readPage({before:'f'.repeat(64)}),{code:'AUDIT_CURSOR_INVALID'});
    await audit.append(input(258));assert.equal((await audit.readPage({limit:1})).items[0].requestId,'synthetic_258');
    const before=await files(root);await audit.readPage({limit:100});await audit.readPage({limit:1,match:r=>r.outcome==='success'});assert.deepEqual(await files(root),before);
  });
  await t.test('Manipulation in einem alten Archiv sperrt auch eine neue Seite und unbekannte Cursor ohne Teilresultat',async()=>{
    const directory=path.join(root,'storage/audit/archive'),name=(await fs.readdir(directory)).sort()[0],file=path.join(directory,name);
    const original=await fs.readFile(file,'utf8');await fs.writeFile(file,original.replace('settings.change','settings.bad'));
    await assert.rejects(audit.readPage({limit:1}),/Verkettung/);
    await assert.rejects(audit.readPage({after:'f'.repeat(64)}),/Verkettung/);
    await fs.writeFile(file,original);assert.equal((await audit.readPage({limit:1})).items.length,1);
    const active=path.join(root,'storage/audit/events.jsonl'),tail=await fs.readFile(active,'utf8');await fs.writeFile(active,tail.trimEnd());
    await assert.rejects(audit.readPage({limit:1}),/unvollständig/);
    await fs.writeFile(active,tail);assert.equal((await audit.readPage({limit:1})).items.length,1);
  });
});
