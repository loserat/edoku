const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./helpers/integrationFixture');
const {createDocumentationWorkflowService}=require('../services/documentationWorkflowService');
const {createDocumentAssistantService}=require('../services/documentAssistantService');
const {readJson,writeJson}=require('../services/jsonService');
const {dataFilesForProject}=require('../services/projectArchiveService');
test('GUI assessment reuse preserves the full plan and remains fresh between requests',async()=>{
 const f=await fixture();try{
  const assistant=createDocumentAssistantService(f.root),workflow=createDocumentationWorkflowService(f.root);
  const job=assistant.create('alice','same',{instruction:'Synthetische Prüfung der gemeinsamen Projektbewertung.'});
  const ordinary=await workflow.inspect('alice','same',{jobId:job.id,includeDatasheets:true});
  const detailed=await workflow.inspectWithAssessment('alice','same',{jobId:job.id,includeDatasheets:true});
  assert.deepEqual(detailed.plan,ordinary);assert.equal(detailed.readiness.projectId,'same');
  const file=dataFilesForProject(f.root,'alice','same').projekt,project=await readJson(file,{});
  await writeJson(file,{...project,auftraggeber:'Künstliche neue Angabe'});
  const fresh=await workflow.inspectWithAssessment('alice','same',{jobId:job.id});
  assert.equal(fresh.data.projekt.auftraggeber,'Künstliche neue Angabe');
  assert.notEqual(fresh.plan.projectETag,ordinary.projectETag);
  assert.ok(!fresh.readiness.issues.some(row=>row.code==='PROJECT_FIELD_MISSING'&&row.field==='auftraggeber'));
  await assert.rejects(workflow.inspectWithAssessment('bob','same',{jobId:job.id}),/gefunden|Projekt|Auftrag/);
 }finally{await f.cleanup();}
});
