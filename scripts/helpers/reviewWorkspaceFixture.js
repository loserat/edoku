// Nur künstliche Daten im Root des vorhandenen integrationFixture, keine Installation.
const { PDFDocument } = require('pdf-lib');
const { dataFilesForProject } = require('../../services/projectArchiveService');
const { writeJson } = require('../../services/jsonService');
const { createDocumentAssistantService } = require('../../services/documentAssistantService');
const { scopes } = require('../../src/api/schemas');
async function seed(f) {
  const files=dataFilesForProject(f.root,'alice','same'),area='Elektroinstallation / DIN VDE 0100';
  await writeJson(files.leistungsbereiche,{aktiv:[area],optionen:[area]});
  await writeJson(files.geraetelisten,[{id:'devices',aktiv:true,leistungsbereich:area,positionen:[
    {pos:1,hersteller:'Schneider Electric',typ:'ART100',system:'Beispielgerät'},
    {pos:2,hersteller:'Schneider Electric',typ:'DOC200',system:'Beispielgerät'}]}]);
  const assistant=createDocumentAssistantService(f.root,{db:f.db,verificationService:f.productVerification});
  const job=assistant.create('alice','same',{instruction:'Künstliche Vorschau der gemeinsamen Dateiprüfung. Keine realen Geräte oder Unterlagen.'});
  const pdf=await PDFDocument.create();pdf.addPage().drawText('edoku - Synthetische Projektuebersicht\nNur UI-Vorschau. Keine fachliche Freigabe.',{x:45,y:700,size:16});
  const document=await assistant.propose('alice',job.id,{title:'Projektübersicht – Vorschlag',category:'Nachweise',sourceLabel:'Künstliches Preview-Fixture',reason:'Nur künstliche Daten zur optischen und funktionalen Prüfung.'},{buffer:Buffer.from(await pdf.save()),originalName:'synthetic-review.pdf'});
  const token=f.makeToken('alice',{scopes}).token;
  async function propose(kind,position,model) {
    const revision=(await f.request('/projects/same',{token})).etag;
    const response=await f.request('/projects/same/article-candidates',{token,method:'POST',headers:{'If-Match':revision},body:{kind,target:{listId:'devices',position},category:'Datenblätter',reason:'Synthetische belegte '+(kind==='article'?'Artikel':'Quellen')+'auswahl.',candidates:[{manufacturer:'Schneider Electric',model,title:kind==='article'?'Beispielgerät – Zuordnung':'Beispielgerät – Herstellerdatenblatt',differences:'Ausschließlich künstliche Vorschau.',manufacturerPageUrl:'https://www.se.com/de/de/product/'+model+'/item/',sourceUrl:'https://www.se.com/synthetic-'+model+'.pdf',evidence:{sourceLabel:'Künstlicher Herstellerbeleg',sourceQuote:'Synthetischer Artikel '+model}}]}});
    if(response.status!==201)throw Error('Kandidaten-Fixture: '+JSON.stringify(response.data));
    return response.data.data;
  }
  return {jobId:job.id,pdfId:document.id,articleGroup:await propose('article',1,'ART101'),documentGroup:await propose('document',2,'DOC200')};
}
module.exports={seed};
