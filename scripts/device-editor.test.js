const test = require('node:test'), assert = require('node:assert/strict');
const { fixture } = require('./helpers/integrationFixture');
const { client } = require('./gui-consistency.test');
const { readJson, writeJson } = require('../services/jsonService');
const { dataFilesForProject } = require('../services/projectArchiveService');
const { pageView, validateEdit, rowToken } = require('../services/deviceListEditorService');
const area = 'Elektroinstallation / DIN VDE 0100';
const rows = count => [{ id:'devices', aktiv:true, leistungsbereich:area, titel:'Künstliche große Liste', positionSequence:count + 7, custom:{keep:true}, positionen:Array.from({length:count}, (_,i) => ({pos:i+1, typ:'TEST-'+(i+1), hersteller:'Test', beschreibung:'synthetisch', spannung:0, menge:0, einheit:'Stk', datenblattId:'keep-approved', custom:{keep:i}})) }];
function field(html, name) { return html.match(new RegExp('name="'+name+'" value="([^"]*)"'))?.[1]; }
test('Seitensuche begrenzt nur die Ansicht, nicht Bestand oder stabile Positionsnummern', () => {
  const lists=rows(1000), before=JSON.stringify(lists), result=pageView(lists,{seite:'20'});
  assert.equal(result.rows.length,50); assert.equal(result.rows[0].pos,951); assert.equal(result.total,1000);
  assert.deepEqual(pageView(lists,{q:'TEST-999'}).rows.map(row=>row.pos),[999]);
  assert.equal(pageView(lists,{seite:'99999999999'}).page,20);
  const deepEdit=pageView(lists,{bearbeiten:'999'});assert.equal(deepEdit.page,20);assert.equal(deepEdit.editPosition,999);
  assert.equal(pageView(lists,{bearbeiten:'1001'}).editPosition,null);
  assert.equal(pageView(lists,{listen:'alle'}).showAllLists,true);assert.equal(pageView(lists).showAllLists,false); assert.equal(JSON.stringify(lists),before);
  assert.throws(()=>validateEdit(lists,{listId:'devices',position:'1',rowToken:rowToken('devices',lists[0].positionen[0]),fields:{datenblattId:'other'}}),/Felder/);
  assert.throws(()=>validateEdit(lists,{listId:'devices',position:'2',rowToken:rowToken('devices',lists[0].positionen[0]),fields:{typ:'x'}}),/geändert/);
  lists[0].positionen[0].beschreibung=0;
  assert.deepEqual(validateEdit(lists,{listId:'devices',position:'1',rowToken:rowToken('devices',lists[0].positionen[0]),fields:{beschreibung:'0'}}).patch,{});
});
test('Große GUI speichert nur eine Position; andere Seiten, Bezüge, Nullwerte und Altmetadaten bleiben erhalten',async()=>{
  const f=await fixture({setup:async({root})=>{await writeJson(dataFilesForProject(root,'alice','same').geraetelisten,[...rows(1000),{id:'untouched',aktiv:false,leistungsbereich:area,positionen:[{pos:9,custom:'other'}]}]);}});
  try{
    const files=dataFilesForProject(f.root,'alice','same'),before=await readJson(files.geraetelisten,[]), ui=await client(f), view=await ui.request('/geraetelisten');
    assert.equal(view.status,200); assert.ok(view.bytes.length<300000,'bounded HTML: '+view.bytes.length); assert.equal((view.text.match(/data-device-row-form/g)||[]).length,50); assert.ok(!view.text.includes('value="TEST-999"'));
    const first=view.text.match(/<form id="device-row-1"[\s\S]*?<\/form>/)[0];
    const body={_csrf:field(first,'_csrf'),_projectRevision:field(first,'_projectRevision'),listId:'devices',position:'1',rowToken:field(first,'rowToken'),'fields[typ]':'GEÄNDERT'};
    const save=await ui.request('/geraetelisten/position',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body)});
    assert.equal(save.status,200,save.text); const result=JSON.parse(save.text); assert.equal(result.ok,true); assert.ok(result.projectDataRevision);
    const after=await readJson(files.geraetelisten,[]),expected=structuredClone(before);expected[0].positionen[0].typ='GEÄNDERT'; assert.deepEqual(after,expected);
    const stale=await ui.request('/geraetelisten/position',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body)});assert.equal(stale.status,409);assert.deepEqual(await readJson(files.geraetelisten,[]),expected);
    const searched=await ui.request('/geraetelisten?ansicht=seiten&liste=devices&q=TEST-999');assert.equal(searched.status,200);assert.equal((searched.text.match(/data-device-row-form/g)||[]).length,1);assert.ok(searched.text.includes('value="TEST-999"'));
    const inactive=await ui.request('/geraetelisten?ansicht=seiten&liste=untouched&bearbeiten=9');assert.equal(inactive.status,200);assert.ok(inactive.text.includes('open data-dialog-fallback'));assert.equal((inactive.text.match(/data-device-row-form/g)||[]).length,0);assert.ok(inactive.text.includes('schreibgeschützt'));
    const deep=await ui.request('/geraetelisten?ansicht=seiten&liste=devices&bearbeiten=999');assert.equal(deep.status,200);assert.ok(deep.text.includes('id="device-dialog-999"'));assert.ok(deep.text.includes('open data-dialog-fallback'));assert.deepEqual(await readJson(files.geraetelisten,[]),expected);
    const foreign=await ui.request('/geraetelisten?liste=not-accessible');assert.equal(foreign.status,200);assert.ok(!foreign.text.includes('bob same'));
  }finally{await f.cleanup();}
});
