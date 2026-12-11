// Protokollarten und Originalbezüge; keine Bestätigung einer ausgeführten Einweisung/Abnahme.
const PROTOCOLS=Object.freeze({
  abnahme:{category:'Abnahmeprotokolle',chapter:'8',title:'VOB-Abnahmeprotokoll'},
  einweisung:{category:'Einweisungsprotokolle',chapter:'9',title:'Einweisungsprotokoll'}
});
function protocolKind(entry={}){
  if(entry.dokumenttyp==='Abnahmeprotokoll')return 'abnahme';
  if(entry.dokumenttyp==='Einweisungsprotokoll')return 'einweisung';
  return Object.keys(PROTOCOLS).find(key=>entry.category===PROTOCOLS[key].category)||null;
}
function protocolTargets(matrix=[]){
  return [...require('./betriebskarteiService').targets(matrix), ...Object.entries(PROTOCOLS).flatMap(([kind,config])=>{
    const active=matrix.filter(e=>e.aktiv&&e.export),specific=active.filter(e=>protocolKind(e)===kind);
    const selected=specific.length?specific:active.filter(e=>String(e.originalKapitel||e.kapitel)===config.chapter&&e.dokumenttyp==='Kapitel');
    return selected.map(e=>({id:e.id,title:e.titel,chapter:e.kapitel,kind,category:config.category}));
  })];
}
function resolveProtocolTarget(matrix,input={},required=true){
  if(input.category===require('./betriebskarteiService').CATEGORY)return require('./betriebskarteiService').resolveTarget(matrix,input,required);
  const kind=protocolKind({category:input.category});
  if(!kind){if(input.matrixDocumentId)throw Object.assign(new Error('Ein Protokollbezug ist nur für Abnahme- und Einweisungsprotokolle zulässig.'),{status:400});return '';}
  const options=protocolTargets(matrix).filter(e=>e.kind===kind);
  const selected=input.matrixDocumentId?options.filter(e=>e.id===input.matrixDocumentId):options.length===1?options:options.filter(e=>String(e.chapter)===String(input.kapitel));
  if(selected.length===1)return selected[0].id;
  if(!required)return '';
  throw Object.assign(new Error(options.length?'Bitte das konkrete Protokoll auswählen, das dieses PDF im Export ersetzen soll.':'Für diese Protokollart ist kein aktives Kapitel vorhanden. Bitte die Dokumentenmatrix prüfen.'),{status:400,code:'PROTOCOL_TARGET_REQUIRED'});
}
function assertProtocolPdf(category,mime){if((protocolKind({category})||category===require('./betriebskarteiService').CATEGORY)&&mime!=='application/pdf')throw Object.assign(new Error('Protokolle und Betriebskarteien bitte als PDF hochladen.'),{status:415});}
module.exports={PROTOCOLS,protocolKind,protocolTargets,resolveProtocolTarget,assertProtocolPdf};
