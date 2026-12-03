const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),vm=require('node:vm');

async function setup(){
 const source=await fs.readFile(path.join(__dirname,'../public/js/app.js'),'utf8');
 const start=source.indexOf('  const deviceToolMenus = '),end=source.indexOf('  // * INFO: Hauptnavigation innerhalb der Gerätelisten:',start);
 assert.ok(start>=0&&end>start,'Tatsächliche Menüinitialisierung muss im Browserprogramm vorhanden sein.');
 const listeners=new Map(),deferred=[],inside={},outside={};
 const make=()=>{const events=new Map(),trigger={focused:false,focus(){this.focused=true;}},popup={style:{removeProperty(){},transform:''},getBoundingClientRect:()=>({left:20,right:340})};return{open:true,events,trigger,addEventListener:(type,fn)=>events.set(type,fn),contains:node=>node===inside,querySelector:selector=>selector==='summary'?trigger:popup};};
 const controls=[];
 const menus=[make(),make()];menus.forEach(menu=>{const events=new Map();controls.push(events);menu.querySelectorAll=()=>[{addEventListener:(type,fn)=>events.set(type,fn)}];});
 const document={activeElement:inside,querySelectorAll:()=>menus,addEventListener:(type,fn)=>listeners.set(type,fn)};
 vm.runInNewContext(source.slice(start,end),{document,window:{innerWidth:1000,addEventListener(){},setTimeout:fn=>deferred.push(fn)}});
 return{menus,listeners,document,deferred,inside,outside,controls};
}
test('Werkzeugmenü bleibt bei Innenklick und vorgelagertem Fokusverlust bedienbar',async()=>{
 const f=await setup(),menu=f.menus[0];
 // Maus-/Labelklick: Ein Browser kann den Fokus zunächst zum Body verschieben.
 menu.events.get('focusout')?.({relatedTarget:f.outside});
 assert.equal(menu.open,true,'Fokusverlust darf den folgenden Innenklick nicht verhindern.');
 f.listeners.get('click')({target:f.inside});assert.equal(menu.open,true);
 f.listeners.get('click')({target:f.outside});assert.equal(menu.open,false);
 for(const type of ['input','change']){let stopped=false;f.controls[0].get(type)({stopPropagation(){stopped=true;}});assert.equal(stopped,true,'Lokale Werkzeugwerte dürfen kein Formular-Auto-Save auslösen.');}
});
test('Escape und Tab schließen gezielt; ein anderes geöffnetes Menü wird geschlossen',async()=>{
 const f=await setup(),menu=f.menus[0];let prevented=false;
 menu.events.get('keydown')({key:'Escape',preventDefault(){prevented=true;}});
 assert.equal(menu.open,false);assert.equal(prevented,true);assert.equal(menu.trigger.focused,true);
 menu.open=true;menu.events.get('keydown')({key:'Tab'});assert.equal(menu.open,true);
 f.document.activeElement=f.inside;f.deferred.shift()();assert.equal(menu.open,true);
 menu.events.get('keydown')({key:'Tab'});f.document.activeElement=f.outside;f.deferred.shift()();assert.equal(menu.open,false);
 menu.open=true;f.menus[1].open=true;menu.events.get('toggle')();assert.equal(menu.open,true);assert.equal(f.menus[1].open,false);
});
