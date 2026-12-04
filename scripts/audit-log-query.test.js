const test=require('node:test'),assert=require('node:assert/strict');
const {queryOptions,pageUrl,logView}=require('../services/auditLogPresentationService');
test('Logfilter begrenzen freie Eingaben und verwerfen Mehrfachparameter oder ungültige Cursor vor dem Lesen',async()=>{
 for(const query of [{q:'a'.repeat(101)},{q:['one','two']},{group:'arbitrary'},{period:'yesterday'},{outcome:'deleted'},{actor:'../other'},{before:'wrong'},{before:'a'.repeat(64),after:'b'.repeat(64)}]) {
  assert.throws(()=>queryOptions(query),{status:400});
  await assert.rejects(logView({query,users:[],audit:{readPage(){throw Error('Must not read');}}}),{status:400});
 }
 assert.equal(queryOptions({q:'  Gerät  '}).q,'Gerät');
});
test('Heute verwendet den Berliner Kalendertag; 7/30 Tage sind begrenzte vergangene Zeitfenster',async()=>{
 const records=[['before-day','2026-12-03T22:59:59Z'],['start-day','2026-12-03T23:00:00Z'],['now','2026-12-04T00:00:00Z'],['future','2026-12-04T00:00:01Z'],['week','2026-11-26T23:59:59Z'],['start-week','2026-11-27T00:00:00Z'],['month','2026-11-03T23:59:59Z']].map(([requestId,time])=>({event:'login',time,requestId,outcome:'success'}));
 const audit={async readPage({limit,match}){assert.equal(limit,50);const items=records.filter(match);return{items,total:items.length,start:1,end:items.length};}};
 const run=async period=>(await logView({audit,query:{period},users:[],now:new Date('2026-12-04T00:00:00Z')})).events.map(record=>record.requestId);
 assert.deepEqual(await run('today'),['start-day','now']);
 assert.deepEqual(await run('7d'),['before-day','start-day','now','start-week']);
 assert.deepEqual(await run('30d'),['before-day','start-day','now','week','start-week']);
});
test('Kombinierte Filter durchsuchen erlaubte Metadaten und Rücksprunglinks erhalten die Auswahl',async()=>{
 const hash='a'.repeat(64),record={event:'assistant.document.approve',time:'2026-12-03T12:00:00Z',actorId:'alice',requestId:'related_request',projectId:'project_test',outcome:'success',hash};
 const audit={async readPage(options){assert.equal(options.before,hash);assert.equal(options.match(record),true);assert.equal(options.match({...record,actorId:'bob'}),false);return{items:[record],total:100,start:51,end:51,hasOlder:true,hasNewer:true};}};
 const result=await logView({audit,query:{q:'DATEI EINZELN',actor:'alice',group:'assistant',outcome:'success',before:hash},users:[{id:'alice',name:'Alice'}]});
 assert.equal(result.events[0].label,'Datei einzeln freigegeben');
 for(const link of [result.logPage.olderUrl,result.logPage.newerUrl]){const params=new URL(link,'http://fixture').searchParams;assert.equal(params.get('actor'),'alice');assert.equal(params.get('group'),'assistant');assert.equal(params.get('outcome'),'success');assert.equal(params.get('q'),'DATEI EINZELN');}
 const newest=new URL(result.logPage.newestUrl,'http://fixture');assert.equal(newest.searchParams.has('before'),false);assert.equal(newest.searchParams.has('after'),false);
 assert.equal(new URL(pageUrl({q:'ä & <text>',outcome:'all'}),'http://fixture').searchParams.get('q'),'ä & <text>');
});
