const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {fixture}=require('./helpers/integrationFixture');
const store=require('../services/projectDataStoreService');
const {writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
const {loadProjectWorkspace}=require('../services/projectWorkspaceService');
const {generateGeraetelisten}=require('../services/pdfService');
test('Large PDF rendering yields and rejects a concurrently changed project before publication',async()=>{
 const f=await fixture();try{
  const file=dataFilesForProject(f.root,'alice','same'),area='Elektroinstallation / DIN VDE 0100';
  await writeJson(file.leistungsbereiche,{aktiv:[area],optionen:[area]});
  const lists=[{id:'devices',titel:'Künstliche Liste',leistungsbereich:area,aktiv:true,export:true,kapitel:'6.1',positionen:Array.from({length:400},(_,i)=>({pos:i+1,hersteller:'Künstlicher Hersteller',typ:'SYNTHETIC-'+i}))}];
  await writeJson(file.geraetelisten,lists);
  let advanced=false;
  await store.withProjectDataTransaction(async()=>{
   const data=await loadProjectWorkspace(f.root,'alice','same');
   const generation=generateGeraetelisten(f.root,data.projekt,data.geraetelisten,data.systemSettings,data.matrix,data.leistungsbereiche,data.anhaenge);
   setImmediate(()=>{f.db.prepare('UPDATE project_data_revisions SET version=version+1 WHERE project_id=? AND user_id=?').run('same','alice');advanced=true;});
   await assert.rejects(generation,error=>error.status===409);
  });
  assert.equal(advanced,true);
  const directory=path.join(f.root,'storage/users/alice/projects/same/output/04_Generiert/Geraetelisten');
  assert.ok(!(await fs.readdir(directory)).some(name=>name.endsWith('.pdf')||name.endsWith('.tmp')));
  assert.equal(f.db.prepare('SELECT payload FROM project_documents WHERE project_id=? AND user_id=? AND name=?').get('same','alice','geraetelisten.json').payload,JSON.stringify(lists));
 }finally{await f.cleanup();}
});
