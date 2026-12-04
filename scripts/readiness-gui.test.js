const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {backupStatus}=require('../services/backupStatusService');
const {completionView}=require('../services/documentationCompletionView');
const {relatedDocuments,comparison}=require('../services/documentComparisonService');
const {createPolishFixture,client,snapshot}=require('./gui-consistency.test');
test('Sicherungsansicht zeigt fehlende/ungültige Nachweise offen und gibt keine privaten Metadaten aus',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'edoku-backup-status-'));try{
    await fs.mkdir(path.join(root,'config'));const file=path.join(root,'config/installationBackupStatus.json');assert.equal((await backupStatus(root)).available,false);
    const record={format:'edoku-backup-status-v1',version:'0.8.0',backupCreatedAt:'2026-01-01T10:00:00Z',checkedAt:'2026-01-01T11:00:00Z',restoreCheckedAt:'2026-01-01T11:00:00Z',manifestSha256:'a'.repeat(64),fileCount:10,bytes:1024,databaseTables:20,imageIncluded:true,restoreVerified:true};
    await fs.writeFile(file,JSON.stringify(record));assert.equal((await backupStatus(root,{now:Date.parse('2026-01-09T12:00:00Z')})).ageDays,8);
    for(const bad of [{...record,restoreVerified:false},{...record,secret:'never expose'},{...record,backupCreatedAt:'2099-01-01T10:00:00Z'},{...record,bytes:-1}]){await fs.writeFile(file,JSON.stringify(bad));const r=await backupStatus(root);assert.equal(r.available,false);assert.ok(!JSON.stringify(r).includes('never expose'));}
    await fs.unlink(file);await fs.symlink(path.join(root,'other.json'),file);assert.equal((await backupStatus(root)).available,false);
  }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('Abschlussansicht übernimmt den Prüfstand und erklärt veraltete Ausgaben ohne Fortschritt zu verändern',()=>{
  const readiness={inputComplete:false,reviewComplete:false,datasheets:{complete:false},progress:{scope:{known:false}},issues:[{code:'PROJECT_FIELD_MISSING',message:'Auftraggeber fehlt.'},{code:'DEVICE_FIELD_MISSING',message:'Typ fehlt.',listId:'x',position:9}]},before=JSON.stringify(readiness);
  const view=completionView(readiness,[{state:'succeeded',current:false}],'/assistent/auftraege/test');assert.equal(view.ready,false);assert.equal(view.unknownScope,true);assert.match(view.output,/veraltet/);assert.match(view.groups[0].items[1].href,/liste=x/);assert.equal(JSON.stringify(readiness),before);
  assert.equal(completionView({...readiness,inputComplete:true,reviewComplete:true,datasheets:{complete:true}},[{state:'succeeded',current:true}]).outputCurrent,true);
});
test('Dateivergleich nutzt ausschließlich belegte Beziehungen und übernimmt keine Freigabe',()=>{
  const left={id:'a',category:'Datenblätter',sha256:'aaa',requirementIds:['one']},right={id:'b',category:'Datenblätter',sha256:'bbb',requirementIds:['one'],state:'approved'},sameTitle={id:'c',category:'Datenblätter',title:'gleich',sha256:'aaa'};
  const job={documents:[left,right,sameTitle,{...right,id:'d',category:'Fotos'}]},before=JSON.stringify(job);
  assert.deepEqual(relatedDocuments(job,left).map(x=>x.id),['b']);assert.equal(comparison(left,right).identical,false);assert.equal(comparison(left,sameTitle).identical,true);assert.equal(JSON.stringify(job),before);
});
test('Abschluss, Sicherung und geschützter Dateivergleich sind in der echten GUI erreichbar',async()=>{
  const f=await createPolishFixture();try{
    const ui=await client(f);
    for(const id of[f.gui.pendingId,f.gui.approvedId]){const row=f.db.prepare('SELECT metadata FROM document_proposals WHERE id=?').get(id);const m=JSON.parse(row.metadata);m.deviceReferences=[{listId:'devices',position:1,manufacturer:'Schneider Electric',model:'SYNTHETIC-CHOICE'}];f.db.prepare('UPDATE document_proposals SET metadata=? WHERE id=?').run(JSON.stringify(m),id);}
    const before=snapshot(f),base='/assistent/auftraege/'+f.gui.jobId;
    const status=await ui.request('/einstellungen/sicherung');assert.equal(status.status,200);assert.match(status.text,/Kein geprüfter Betriebsnachweis/);
    const output=await ui.request(base+'?ansicht=export');assert.equal(output.status,200);assert.match(output.text,/Was fehlt bis zur Ausgabe/);
    const compare=await ui.request(base+'/dateien/'+f.gui.pendingId+'/vergleich/'+f.gui.approvedId);assert.equal(compare.status,200);assert.equal((compare.text.match(/data-pdf-preview/g)||[]).length,2);assert.ok(!compare.text.includes('data-document-approval'));
    const unknown=await ui.request(base+'/dateien/'+f.gui.pendingId+'/vergleich/not-found');assert.equal(unknown.status,404);assert.equal(snapshot(f),before);
  }finally{await f.cleanup();}
});
