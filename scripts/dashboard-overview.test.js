const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),ejs=require('ejs');
const {createPolishFixture,client,snapshot}=require('./gui-consistency.test');
const {buildDashboardStats}=require('../services/dashboardService');
const {buildProgress}=require('../services/documentationProgressService');
const area='Elektroinstallation / DIN VDE 0100';
function example(){return {projekt:{projektname:'Künstliches Dashboard <script>alert(1)</script>',projektnummer:'GUI-TEST',auftraggeber:'Test',liegenschaft:'Testgebäude',baumassnahme:'Erweiterung'},leistungsbereiche:{aktiv:[area]},matrix:[],geraetelisten:[{id:'one',aktiv:true,leistungsbereich:area,positionen:[{pos:1,hersteller:'Test',typ:'SYN-1',custom:{keep:true}}]},{id:'inactive',aktiv:false,leistungsbereich:'Nicht ausgewählt',positionen:[{pos:2}]}],brandschutz:[],exportliste:[],anhaenge:[]};}
async function render(stats){return ejs.renderFile(path.join(__dirname,'../views/dashboard.ejs'),{active:'dashboard',stats,flash:null},{includer:()=>({template:' '})});}
test('Übersicht nutzt den bestehenden Prüfstand und zählt ausschließlich aktive Geräte ohne Bestandsänderung',()=>{
 const data=example(),before=JSON.stringify(data),progress=buildProgress(data,{pendingFiles:2,coverage:{articles:4,approved:1,pending:2}}),stats=buildDashboardStats({...data,progress});assert.strictEqual(stats.completion,progress);assert.equal(stats.geraetelisten.positionen,1);assert.equal(stats.brandschutz.aktiv,0);assert.equal(JSON.stringify(data),before);
});
test('Offener Umfang, ausstehende Einzelprüfung und vollständige Erfassung bleiben klar getrennt',async()=>{
 const data=example(),progress=buildProgress(data,{pendingFiles:2,coverage:{articles:4,approved:1,pending:2}}),stats=buildDashboardStats({...data,progress});const before=JSON.stringify(stats),html=await render(stats);
 assert.match(html,/2 Dateien warten auf dich/);assert.match(html,/href="\/assistent\?ansicht=dateien" class="button-link overview-button"/);assert.match(html,new RegExp('aria-valuenow="'+progress.percent+'"'));assert.ok(!html.includes('<script>alert(1)</script>'));assert.equal(JSON.stringify(stats),before);
 const empty={...data,leistungsbereiche:{aktiv:[]},geraetelisten:[],progress:undefined},unknown=buildDashboardStats(empty),unknownHtml=await render(unknown);assert.match(unknownHtml,/Dokumentationsumfang noch offen/);assert.doesNotMatch(unknownHtml,/class="completion-bar"/);assert.doesNotMatch(unknownHtml,/Unterlagen vollständig/);assert.match(unknownHtml,/Leistungsbereiche festlegen/);
 const complete=structuredClone(stats);Object.assign(complete.completion,{complete:true,percent:100,review:{pending:0,complete:true}});const doneHtml=await render(complete);assert.match(doneHtml,/Dokumentation erfasst/);assert.match(doneHtml,/PDF-Ausgabe und fachliche Abnahme werden separat geprüft/);assert.doesNotMatch(doneHtml,/<details/);
});
test('Dashboard ist in der echten GUI erreichbar und verändert weder Daten noch Dateifreigaben',async()=>{
 const f=await createPolishFixture();try{const ui=await client(f),before=snapshot(f),r=await ui.request('/dashboard');assert.equal(r.status,200);assert.match(r.text,/project-overview.css/);assert.match(r.text,/Eine Datei wartet auf dich/);assert.match(r.text,/Vollständigkeit nach Bereich/);assert.match(r.text,/Projektdaten/);assert.doesNotMatch(r.text,/<details/);assert.equal(snapshot(f),before);assert.equal(f.db.prepare('SELECT state FROM document_proposals WHERE id=?').get(f.gui.approvedId).state,'approved');assert.equal(f.db.prepare('SELECT state FROM document_proposals WHERE id=?').get(f.gui.pendingId).state,'pending');}finally{await f.cleanup();}
});
