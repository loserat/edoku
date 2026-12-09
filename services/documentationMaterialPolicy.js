const POLICY='documentation_material_exclusions_v4';
const legacyKeys=['connectionTerminals','cablesAndWires','fasteningMaterial'];
const v2Keys=[...legacyKeys,'distributionTerminals','screwFuses','cableLugsAndConnectors','switchMaterial','installationSystems','smallConsumables'];
const keys=[...v2Keys,'deviceBoxes','junctionBoxes'];
const labels={connectionTerminals:'Verbindungsklemmen (z. B. WAGO)',distributionTerminals:'Verteiler- und Reihenklemmen mit Zubehör',cablesAndWires:'Kabel und Leitungen',fasteningMaterial:'Befestigungsmaterial',screwFuses:'Schraubsicherungen (D01/D02)',cableLugsAndConnectors:'Kabelschuhe und Pressverbinder',switchMaterial:'Schaltermaterial',deviceBoxes:'Schalter- und Gerätedosen (z. B. KAISER, PRIMO)',junctionBoxes:'Abzweig- und Verbindungsdosen (z. B. Spelsberg, WISKA, Hensel)',installationSystems:'Verlegesysteme',smallConsumables:'Kleinverbrauchsmaterial',manual_consumable:'Manuell ausgenommene Verbrauchsmaterialien'};
const newProjectExclusions=Object.freeze({connectionTerminals:true,cablesAndWires:true,fasteningMaterial:true,distributionTerminals:true,screwFuses:false,cableLugsAndConnectors:false,switchMaterial:false,deviceBoxes:false,junctionBoxes:false,installationSystems:false,smallConsumables:false});
const norm=v=>String(v||'').normalize('NFKC').replace(/[®™]/g,'').replace(/[‐‑‒–—−]/g,'-').trim();
function expand(exclusions){return Object.fromEntries(keys.map(k=>[k,typeof exclusions[k]==='boolean'?exclusions[k]:k==='distributionTerminals'?exclusions.connectionTerminals===true:false]));}
function historicalSample(row={}){
 const explicit=/\b(?:Beispieldatensatz|Testposition|Musterposition)\b/i;
 return explicit.test([row.typ,row.beschreibung].filter(Boolean).join(' '))||/^(?:Beispieldatensatz|Testposition|Musterposition)(?:\s*$|\s*[.;|])/i.test(norm(row.bemerkung));
}
function explicit(project={}){
 const value=project.assistantMaterialPolicy;if(value===undefined)return false;
 const required=value?.version===1?legacyKeys:value?.version===2?v2Keys:keys;
 if(!value||![1,2,3].includes(value.version)||!value.exclusions||!required.every(k=>typeof value.exclusions[k]==='boolean')||keys.some(k=>k in value.exclusions&&typeof value.exclusions[k]!=='boolean'))throw Object.assign(new Error('Die gespeicherten Materialregeln sind ungültig.'),{status:409,apiCode:'MATERIAL_POLICY_INVALID'});
 return true;
}
function effective(project={}){
 const old=project.assistantWorkflow?.excludeConsumables!==false;
 const exclusions=expand(explicit(project)?project.assistantMaterialPolicy.exclusions:{connectionTerminals:old,cablesAndWires:false,fasteningMaterial:old});
 return {policy:POLICY,exclusions,excludedGroups:keys.filter(k=>exclusions[k]),origin:explicit(project)?'project_settings':'legacy_defaults',fileApproval:'manual_gui_per_file'};
}
const activeTerminalDevice=/^(?:Elektronik(?:klemmen?)?|elektronisch|Steuerung|SPS|I\/O|Relais(?:klemmen?)?|Netzteil|Sensor|Aktor|Messgerät|Messumformer|Schutzschalter|Überspannungsschutz)\b|\b(?:mit|inkl(?:usive)?\.?)\s+(?:(?:integriert|eingebaut)(?:er|e|em|en)?\s+)?(?:Elektronik|Steuerung|SPS|I\/O|Relais|Netzteil|Sensor|Aktor|Messgerät|Messumformer|Schutzschalter|Überspannungsschutz)\b/i;
function passiveTerminalAccessory(fields){
 // Nur primäre Bezeichnungen, keine Bemerkungen, Marken oder Zubehörnennungen
 // eines vollständigen Geräts. Unklare Endhalter/Platten bleiben relevant.
 if(fields.some(v=>activeTerminalDevice.test(v)))return false;
 return fields.some(v=>/^Klemmen?$/i.test(v)||/^(?:Universal[- ]?Endhalter|(?:Steck|Quer|Klemmen)[- ]?brücken?)\b/i.test(v)||/^(?:Endhalter|Endplatten?|Abschlussplatten?|Trennplatten?|Trennw(?:and|ände))\b.*\b(?:Reihen|Verteiler|Durchgangs|Installationsetagen|Schutzleiter)klemmen?\b/i.test(v)||/^Klemmen[- ]?(?:Endhalter|Endplatten?|Abschlussplatten?|Trennplatten?|Trennw(?:and|ände))\b/i.test(v));
}
function classify(row={}){
 const brand=norm(row.hersteller);
 const primary=v=>{v=norm(v);return brand&&v.toLocaleLowerCase('de').startsWith(brand.toLocaleLowerCase('de')+' ')?v.slice(brand.length).trim():v;};
 const type=primary(row.typ),text=[type,primary(row.beschreibung),primary(row.kategorie)];
 // Einbaudaten, Brandschutz und komplette technische Geräte sind keine Verbrauchsteile.
 if(text.some(v=>/\b(?:Brandschutz|Kabelabschottung|Funktionserhalt)/i.test(v))||text.some(v=>/^(?:Leitungsschutzschalter|Sicherungsautomat|Sicherungslasttrennschalter|Fehlerstromschutzschalter|FI[- ]|RCD\b|Reiheneinbaugerät|Klemmenkasten|Unterverteilung|Steuerung|SPS)\b/i.test(v)))return null;
 if(/^WAGO(?:\s|$)/i.test(brand)&&/^750[-\s]/.test(type))return null;
 // Nur ausdrücklich bezeichnete passive Dosen; ein Markenname oder eine
 // Zahlenkennung allein nimmt weder Verteiler noch aktive Geräte aus.
 const deviceBox=text.some(v=>/^(?:(?:Unterputz|Aufputz|Hohlwand|Betonbau|UP|AP)[- ]+)?(?:Schalterdosen?|Gerätedosen?|Geräte[- ]?Verbindungsdosen?|Schalter[-/ ]*(?:und[- ]+)?Gerätedosen?|Hohlwand(?:[- ](?:Geräte|Schalter))?dosen?|Beton(?:bau)?(?:[- ](?:Geräte|Schalter))?dosen?|Unterputzdosen?)\b/i.test(v));
 const junctionBox=text.some(v=>/^(?:(?:Unterputz|Aufputz|UP|AP)[- ]+)?(?:(?:Kabel|Installations)[- ]?)?(?:Abzweigdosen?|Abzweigk[aä]sten?|Verbindungsdosen?|Verteilerdosen?)\b/i.test(v));
 if(deviceBox||junctionBox){
  if(text.some(v=>/\b(?:mit|inkl(?:usive)?\.?|integriert(?:er|e|em)?)\s+(?:einer?\s+)?(?:Steuerung|Elektronik|Netzteil|Schutzschalter|Schaltgerät|Sicherungs|Überspannungs)/i.test(v)))return null;
  return deviceBox?'deviceBoxes':'junctionBoxes';
 }

 if(text.some(v=>/^(?:Verteiler|Hauptleitungsabzweig|Reihen|Durchgangs|Installationsetagen|Etagen|Doppelstock|Dreistock|Schutzleiter|N[- ]Trenn)klemmen?\b/i.test(v)))return 'distributionTerminals';
 if(/^WAGO(?:\s|$)/i.test(brand)&&/^(?:221|222|224|2273)[-\s]/.test(type))return 'connectionTerminals';
 if(text.some(v=>/^(?:(?:elektrische|isolierte)\s+)?(?:Verbindungs|Hebel|Steck|Leuchten|Dosen|Abzweig|Federzug|Federsteck|Installations)klemmen?\b/i.test(v)))return 'connectionTerminals';
 if(passiveTerminalAccessory([type,primary(row.beschreibung)]))return 'distributionTerminals';
 if(text.some(v=>/^(?:Schraubsicherungen?|NEOZED|DIAZED|D0[12](?=[-\s/]|GG|$)|(?:Sicherungs|Schmelz)eins[aä]tze?\b.*\bD0[12])|^D0[12]GG/i.test(v)))return 'screwFuses';
 if(text.some(v=>/^(?:(?:Rohr|Press|Ring|Gabel|Stift)?kabelschuhe?|Pressverbinder|Stoßverbinder|Stossverbinder|Verbindungshülsen?)\b/i.test(v)))return 'cableLugsAndConnectors';
 if(text.some(v=>/^(?:Kabel|Leitungen?|Datenkabel|Brandmelde(?:kabel|leitung)|Installations(?:kabel|leitung)|Energiekabel|Steuer(?:kabel|leitung)|Patchkabel|Netzwerkkabel|Netzwerkleitung|LWL[-\s]Kabel|Koaxialkabel|Gummischlauchleitung|Fernmeldeleitung)\b/i.test(v)))return 'cablesAndWires';
 if(/^(?:NYM|NYY|N2XH|N2XY|NHXMH|N2XCH)(?:[-\s]?[JO])?(?=\s|\d|$)/i.test(type)||/^(?:J[- ]?Y\(?St\)?Y|JE[- ]?H\(?St\)?H)(?=\s|\d|$)/i.test(type)||/^H0[357](?:V|R|RN|VV|RR|BQ)[A-Z-]*(?:\s*\d|$)/i.test(type))return 'cablesAndWires';
 // Systemgebundene Trassen-/Rohrteile werden nur mit der eigenen Gruppe ausgenommen.
 if(/^(?:KTUM|HUF|HDUF|RLVC)(?:\b|(?=\d))/i.test(type)||text.some(v=>/^(?:Kabelrinne|Kabeltrasse|Kabelkanal|Installationskanal|Brüstungskanal|Installationsrohr|Elektroinstallationsrohr|Stangenrohr|Wellrohr|Kabelschutzrohr|Kunststoffpanzerrohr|Stahlpanzerrohr|Panzerrohr|Ausleger|Hängestiel|Tragsystem|Montageschiene|Schienenhalter|Kabelschelle|Rohrschelle)\b/i.test(v)))return 'installationSystems';
 if(text.some(v=>/^(?:Schaltermaterial|Schalterprogramm|(?:Aus|Wechsel|Kreuz|Serien|Doppel|Jalousie|Universal)schalter|Wipp(?:schalter|taster)|(?:Schalter)?wippen?|Zentral(?:platten?|scheiben?|stücke?)|Abdeckrahmen|Schutzkontaktsteckdosen?|SCHUKO(?:[- ]Steckdosen?)?)\b/i.test(v)))return 'switchMaterial';
 if(text.some(v=>/^(?:Befestigungsmaterial|Schrauben?|Blechschrauben?|Sechskantschrauben?|Senkkopfschrauben?|Montageschrauben?|Unterlegscheiben?|Dübel|Kabelbinder|Muttern?|Sechskantmuttern?|Gewindestangen?|Stockschrauben?)\b/i.test(v)))return 'fasteningMaterial';
 if(text.some(v=>/^(?:Verbrauchsmaterial|Kleinmaterial|Isolierb[aä]nd(?:er)?|Isolierband|Aderendhülsen?|Zinkspray|Kontaktspray|Markierstifte?|Schrumpfschläuche|Schrumpfschlauch)\b/i.test(v)))return 'smallConsumables';
 // Bei fehlender Beschreibung kann die ausdrücklich hinterlegte Materialgruppe
 // tragen. Bekannte Geräte-/Materialklassen oben haben weiterhin Vorrang.
 if(!primary(row.beschreibung)&&/^(?:Reihen|Verteiler|Durchgangs|Installationsetagen|Schutzleiter)klemmen(?:system|zubehör)$/i.test(primary(row.system))&&!activeTerminalDevice.test(type))return 'distributionTerminals';
 return null;
}
const MANUAL_CONSUMABLE_CATEGORY='Verbrauchsmaterial (nicht dokumentieren)';
function manualExcluded(row){return norm(row?.kategorie).toLocaleLowerCase('de')===MANUAL_CONSUMABLE_CATEGORY.toLocaleLowerCase('de')?'manual_consumable':null;}
function excluded(row,project){const manual=manualExcluded(row);if(manual)return manual;const group=classify(row);return group&&effective(project).exclusions[group]?group:null;}
function projectLists(lists,project){
 if(!explicit(project)&&!lists.some(list=>(list.positionen||[]).some(manualExcluded)))return lists;
 return lists.map(list=>({...list,positionen:(list.positionen||[]).filter(row=>!(manualExcluded(row)||explicit(project)&&excluded(row,project)))})).filter((list,index)=>!lists[index].positionen?.length||list.positionen.length);
}
function save(project,exclusions,{actor,source,evidence}){
 const before=effective(project).exclusions;exclusions={...before,...exclusions};if(keys.every(k=>before[k]===exclusions[k])&&explicit(project))return false;
 const history=project.assistantMaterialHistory||[];
 if(!Array.isArray(history)||history.length>=200)throw Object.assign(new Error('Die Materialregel-Historie ist ungültig oder voll.'),{status:409,apiCode:'MATERIAL_POLICY_HISTORY_LIMIT'});
 const at=new Date().toISOString();project.assistantMaterialPolicy={...project.assistantMaterialPolicy,version:3,exclusions:{...exclusions},updatedAt:at,updatedBy:actor};
 project.assistantMaterialHistory=[...history,{before,after:{...exclusions},actor,source,evidence,recordedAt:at}];return true;
}
function excludedRequirement(data,requirement){
 if(!['Datenblätter','Bedienungsanleitungen'].includes(requirement.category))return false;
 const refs=requirement.devices||(requirement.device?[requirement.device]:[]);
 return refs.length>0&&refs.every(ref=>{
  const list=data.geraetelisten.find(item=>item.id===ref.listId);
  const row=list?.positionen.find((r,i)=>Number(r.pos||i+1)===ref.position);
  return row&&(manualExcluded(row)||explicit(data.projekt)&&excluded(row,data.projekt));
 });
}
function historicalRequirement(data,requirement){
 if(!['Datenblätter','Bedienungsanleitungen'].includes(requirement.category))return false;
 const refs=requirement.devices||(requirement.device?[requirement.device]:[]);
 return refs.length>0&&refs.every(ref=>{
  const list=data.geraetelisten.find(item=>item.id===ref.listId),row=list?.positionen.find((r,i)=>Number(r.pos||i+1)===ref.position);
  return row&&historicalSample(row);
 });
}
function assertIncluded(row,project){const group=manualExcluded(row)||explicit(project)&&excluded(row,project);if(group)throw Object.assign(new Error(`${labels[group]||'Manuell ausgenommene Verbrauchsmaterialien'} sind im Doku-Assistenten ausgeschlossen. Projektregeln beachten.`),{status:409,apiCode:'DOCUMENTATION_MATERIAL_EXCLUDED'});}
module.exports={POLICY,keys,v2Keys,legacyKeys,expand,labels,newProjectExclusions,effective,explicit,classify,excluded,projectLists,save,excludedRequirement,assertIncluded,historicalSample,historicalRequirement,manualExcluded,MANUAL_CONSUMABLE_CATEGORY};
