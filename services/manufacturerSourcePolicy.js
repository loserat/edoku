// Trusted publisher roots; administrator-owned config may add verified publishers.
const sources={
 zappzimmermann:['z-z.de'],
 abb:['abb.com'],bachmann:['bachmann.com'],berker:['hager.com','hager.de','berker.com'],
 buschjaeger:['busch-jaeger.de','abb.com'],cellpack:['cellpack.com'],eaton:['eaton.com'],
 eltropa:['eltropa.de'],esser:['esser-systems.com','buildings.honeywell.com'],hegler:['hegler.de'],hensel:['hensel-electric.de','hensel-electric.com'],
 notifier:['notifier.de','buildings.honeywell.com'],srb:['srb-gmbh.de'],xtralis:['xtralis.com','buildings.honeywell.com'],
 indexa:['indexa.de'],klauke:['klauke.com'],mersen:['mersen.com'],phoenixcontact:['phoenixcontact.com'],
 rittal:['rittal.com'],siemens:['siemens.com'],siteco:['siteco.com','siteco.de'],weidmuller:['weidmueller.com'],
 bega:['bega.com'],sikora:['sikora-notlicht.de'],
 bals:['bals.com','bals.cz','bals.nl'],brumberg:['brumberg.com'],esylux:['esylux.com','esylux.de'],
 gira:['gira.de','gira.com'],hager:['hager.com','hager.de'],niedax:['niedax.de','niedax.com','niedax-group.com'],
 mennekes:['mennekes.de','mennekes.org'],warema:['warema.com'],trilux:['trilux.com'],
 schneider:['se.com','schneider-electric.com'],telegartner:['telegaertner.com'],rm:['rdm.com'],eupen:['eupen.com'],
 kaiser:['kaiser-elektro.de','kaiser-elektro.ch','kaisergroup.com'],spelsberg:['spelsberg.de','spelsberg.com'],wiska:['wiska.com'],
 ledvance:['ledvance.de','ledvance.com'],obo:['obo.de','obo.global'],frankische:['fraenkische.com'],
 kleinhuis:['kleinhuis.de'],isoled:['isoled.de','isoled.info','isoled.shop'],striebeljohn:['striebelundjohn.com','abb.com'],
 walther:['walther-werke.de','walther-electric.de'],signify:['signify.com','lighting.philips.com','lighting.philips.de']
};
// Verified official publisher roots. These additions require an exact known
// name/spelling; they deliberately do not extend legacy prefix matching.
const verifiedPublishers={
 brnetwork:{domains:['br-network.de','br-network-shop.de'],names:['BR Network Solutions GmbH']},
 // Exact DEHN-owned download distribution, independently checked against the
 // official product page. This is not a trusted page/root or CloudFront wildcard.
 dehn:{domains:['dehn.de'],documentHosts:['dxeifbnwdc27t.cloudfront.net']},eltako:{domains:['eltako.com']},exsys:{domains:['exsys.de']},
 glamox:{domains:['glamox.com']},iguzzini:{domains:['iguzzini.com']},
 jeanmuller:{domains:['jeanmueller.de','jeanmueller.com']},
 merten:{domains:['se.com'],names:['Schneider Electric']},
 rean:{domains:['rean-connectors.com'],names:['Neutrik AG']},
 sommercable:{domains:['sommercable.com']}
};
const key=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
// Only known publisher spellings are equivalent. Do not globally collapse ae/oe/ue:
// that could merge unrelated brands or override an administrator's exact profile.
const publisherSpellings={
 brnetwork:['BR Network','BR Network Solutions GmbH'],
 phoenixcontact:['Phoenix','Phoenix Contact'],
 buschjaeger:['Busch-Jäger','Busch-Jaeger'],
 weidmuller:['Weidmüller','Weidmueller'],
 telegartner:['Telegärtner','Telegaertner'],
 frankische:['Fränkische','Fraenkische'],
 jeanmuller:['Jean Müller','Jean Mueller']
};
const spellingKeys=Object.fromEntries(Object.entries(publisherSpellings).flatMap(([canonical,names])=>names.map(name=>[key(name),canonical])));
const publisherKey=value=>spellingKeys[key(value)]||key(value);
function namedProfile(manufacturer,registry){
 const normalized=key(manufacturer),canonical=publisherKey(manufacturer);
 return Object.keys(registry).find(name=>key(name)===normalized)||Object.keys(registry).find(name=>publisherKey(name)===canonical);
}
function profileFor(manufacturer,extra={}){
 const normalized=publisherKey(manufacturer),k=({obobettermann:'obo',abbstotz:'abb',abbstriebeljohn:'striebeljohn'})[normalized]||normalized,registry={...sources,...verifiedPublishers,...extra};
 const own=namedProfile(manufacturer,extra)||Object.keys(extra).find(x=>publisherKey(x)===k);
 if(own)return profile(extra[own]);
 const exact=namedProfile(manufacturer,registry)||Object.keys(registry).find(x=>publisherKey(x)===k);
 const alias=exact||Object.keys(sources).find(x=>x.length>=4&&k.startsWith(x));
 return profile((exact?registry[exact]:sources[alias])||[]);
}
function domainsFor(manufacturer,extra={}){return profileFor(manufacturer,extra).domains;}
function documentHostsFor(manufacturer,extra={}){return profileFor(manufacturer,extra).documentHosts||[];}
function profile(value){
 const allowed=Array.isArray(value)?{domains:value,names:[]}:value;
 if(!allowed||typeof allowed!=='object'||Object.keys(allowed).some(k=>!['domains','names','documentHosts'].includes(k))||!Array.isArray(allowed.domains)||allowed.domains.length>32||!Array.isArray(allowed.names||[])||(allowed.names||[]).length>20||!Array.isArray(allowed.documentHosts||[])||(allowed.documentHosts||[]).length>16)
  throw Object.assign(Error('publisher_configuration_invalid'),{code:'PUBLISHER_CONFIGURATION_INVALID'});
 const domains=allowed.domains.map(host=>{
  if(typeof host!=='string'||host.length>253||! /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(host))throw Object.assign(Error('publisher_configuration_invalid'),{code:'PUBLISHER_CONFIGURATION_INVALID'});
  return host.toLowerCase();
 });
 const names=(allowed.names||[]).map(name=>{if(typeof name!=='string'||!name.trim()||name.length>200||/[\u0000-\u001f]/u.test(name))throw Object.assign(Error('publisher_configuration_invalid'),{code:'PUBLISHER_CONFIGURATION_INVALID'});return name.trim();});
 const documentHosts=(allowed.documentHosts||[]).map(host=>{
  if(typeof host!=='string'||host.length>253||! /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(host)
   ||/^(?:cloudfront\.net|amazonaws\.com|azureedge\.net|blob\.core\.windows\.net|storage\.googleapis\.com|googleapis\.com)$/i.test(host))throw Object.assign(Error('publisher_configuration_invalid'),{code:'PUBLISHER_CONFIGURATION_INVALID'});
  return host.toLowerCase();
 });
 return {domains:[...new Set(domains)],names:[...new Set(names)],...(documentHosts.length?{documentHosts:[...new Set(documentHosts)]}:{})};
}
function configuredProfile(manufacturer,extra){const own=namedProfile(manufacturer,extra);return own?profile(extra[own]):null;}
function trustedPage(manufacturer,url,extra){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&domainsFor(manufacturer,extra).some(host=>u.hostname===host||u.hostname.endsWith('.'+host));}catch{return false;}}
// A publisher may serve originals on its own CDN subdomain. Both URLs must
// independently pass trust and share an explicitly registered publisher root.
function samePublisher(manufacturer,pageUrl,pdfUrl,extra={}){
 if(!trustedPage(manufacturer,pageUrl,extra)||!trustedPage(manufacturer,pdfUrl,extra))return false;
 const a=new URL(pageUrl).hostname,b=new URL(pdfUrl).hostname;
 return domainsFor(manufacturer,extra).some(root=>[a,b].every(host=>host===root||host.endsWith('.'+root)));
}
// External originals are a separate administrator-reviewed binding. They never
// become publisher pages and never inherit suffix/subdomain trust. The exact
// published anchor, redirects, public addresses, bytes and article are still
// checked by the product/browser verifiers.
function trustedDocument(manufacturer,pageUrl,pdfUrl,extra={}){
 if(!trustedPage(manufacturer,pageUrl,extra))return false;
 if(samePublisher(manufacturer,pageUrl,pdfUrl,extra))return true;
 try{const u=new URL(pdfUrl);return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&documentHostsFor(manufacturer,extra).includes(u.hostname);}catch{return false;}
}
// Previously verified catalogue alias. New aliases require an administrator's source check.
const articleAliases={frankische:{'FPKu-EM-F 32':'22210032'},brumberg:{'00535500':'5355'},signify:{'72837600':'929001218102'},ledvance:{'PL625RECESS.MOUNTFR.':'4058075402904','PL625SUR.MOUNTKITH75':'4058075472938'},obobettermann:{'DORT3B':'SDE-RW D0RT3B','DORW2B':'SDE-RW D0RW2B','GS-KUP70 (VE2)':'6277290'}};
function aliasFor(manufacturer,model,extra={}){
 const name=key(manufacturer),group=Object.entries(extra).find(([k])=>key(k)===name)?.[1]||articleAliases[name];
 // Rittal prints family prefix and seven digits without the catalogue dot.
 // Preserve the family prefix and every digit; page and PDF still need their own article proof.
 if(name==='rittal'&&!group&&/^(?:DK|SK|VX)\s+\d{4}\.\d{3}$/.test(model))return model.replace('.','');
 return group&&Object.hasOwn(group,model)?String(group[model]):null;
}
function confirmedAlias(manufacturer,model,documentModel,extra={}){return aliasFor(manufacturer,model,extra)===documentModel;}
function publisherNames(manufacturer,extra={}){
 const name=key(manufacturer),configured=configuredProfile(manufacturer,extra),verified=verifiedPublishers[publisherKey(manufacturer)];
 const names=configured?configured.names:(verified?.names||[]);
 return [...new Set([manufacturer,...names,...(publisherSpellings[publisherKey(manufacturer)]||[]),...(!configured&&publisherKey(manufacturer)==='buschjaeger'?['ABB']:[]),...(({rm:['R&M','Reichle & De-Massari'],abbstotz:['ABB'],abbstriebeljohn:['ABB','STRIEBEL & JOHN'],striebeljohn:['STRIEBEL & JOHN','ABB'],berker:['Berker','Hager']})[name]||[])])];
}
function trustSnapshot(manufacturer,urls,extra={}){return urls.slice(0,8).map(url=>({url,trusted:trustedPage(manufacturer,url,extra)}));}
function registryRetry(record,target,extra={}){
 if(record?.outcome!=='blocked'||!Array.isArray(record.publisherTrust)||!/^(?:CANDIDATE_)?MANUFACTURER_SOURCE_UNCONFIRMED$/i.test(record.blockerCode||'')||/redirect|HTTP|TIMEOUT|variant|dimension/i.test(record.reason||''))return false;
 return record.publisherTrust.some(row=>row.trusted===false&&(record.sources||[]).includes(row.url)&&trustedPage(target.manufacturer,row.url,extra));
}
module.exports={trustedPage,samePublisher,trustedDocument,domainsFor,documentHostsFor,confirmedAlias,aliasFor,publisherNames,profile,trustSnapshot,registryRetry};
