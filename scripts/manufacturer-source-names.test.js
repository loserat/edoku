const test=require('node:test'),assert=require('node:assert/strict');
const {domainsFor,trustedPage,samePublisher,publisherNames,registryRetry}=require('../services/manufacturerSourcePolicy');
const {matchDocument}=require('../services/productDocumentMatchingService');

const groups=[
 {names:['Busch-Jäger','Busch-Jaeger','Busch Jaeger','BUSCH-JÄGER','Busch-Ja\u0308ger'],domain:'busch-jaeger.de'},
 {names:['Weidmüller','Weidmueller','WEIDMÜLLER','Weidmu\u0308ller'],domain:'weidmueller.com'},
 {names:['Telegärtner','Telegaertner','TELEGÄRTNER','Telega\u0308rtner'],domain:'telegaertner.com'},
 {names:['Fränkische','Fraenkische','FRÄNKISCHE','Fra\u0308nkische'],domain:'fraenkische.com'}
];

test('Bekannte Umlaut-/Transliterationsformen bleiben derselbe registrierte Publisher',()=>{
 for(const {names,domain}of groups)for(const manufacturer of names){
  assert.ok(domainsFor(manufacturer).includes(domain),manufacturer);
  assert.equal(trustedPage(manufacturer,'https://www.'+domain+'/produkt'),true,manufacturer);
  assert.equal(samePublisher(manufacturer,'https://www.'+domain+'/produkt','https://cdn.'+domain+'/original.pdf'),true,manufacturer);
 }
});

test('Schreibvarianten erlauben keine fremde Domain, unsichere URL oder ähnlich klingende Marke',()=>{
 for(const {names,domain}of groups)for(const manufacturer of names){
  for(const url of ['https://'+domain+'.evil.example/a.pdf','https://evil.example/'+domain+'/a.pdf','http://'+domain+'/a.pdf','https://user:pass@'+domain+'/a.pdf','https://'+domain+':444/a.pdf'])assert.equal(trustedPage(manufacturer,url),false,url);
  assert.equal(samePublisher(manufacturer,'https://www.'+domain+'/produkt','https://evil.example/original.pdf'),false);
 }
 for(const manufacturer of ['Busch-Jaguar','Weidmeuller','TelegaertnerX','Fraenkisch','Andere Marke'])assert.deepEqual(domainsFor(manufacturer),[],manufacturer);
 // No generic ae -> a normalization: these could be independent real publishers.
 assert.deepEqual(domainsFor('Schaefer',{'Schäfer':['separate.example']}),[]);
 assert.equal(trustedPage('Busch-Jäger Konkurrenz','https://busch-jaeger.de'),false);
});

test('Administratorprofile und explizite Sperren gelten über bekannte Schreibvarianten hinweg',()=>{
 for(const {names,domain}of groups){
  const registry={[names[1]]:{domains:['verified.example'],names:['Verified Publisher Ltd']}};
  assert.deepEqual(domainsFor(names[0],registry),['verified.example']);
  assert.equal(trustedPage(names[0],'https://'+domain+'/produkt',registry),false);
  assert.equal(trustedPage(names[0],'https://verified.example/produkt',registry),true);
  assert.ok(publisherNames(names[0],registry).includes('Verified Publisher Ltd'));
  assert.deepEqual(domainsFor(names[1],{[names[0]]:[]}),[]);
  assert.equal(trustedPage(names[1],'https://'+domain+'/produkt',{[names[0]]:[]}),false);
 }
});

test('Ein genaues Administratorprofil hat Vorrang vor einer anders geschriebenen Alternative',()=>{
 const first={domains:['ascii.example'],names:['ASCII Publisher']},second={domains:['umlaut.example'],names:['Umlaut Publisher']};
 const registry={'Busch-Jaeger':first,'Busch-Jäger':second};
 assert.deepEqual(domainsFor('Busch-Jäger',registry),second.domains);
 assert.deepEqual(domainsFor('Busch-Jaeger',registry),first.domains);
 assert.ok(publisherNames('Busch-Jäger',registry).includes('Umlaut Publisher'));
 assert.ok(!publisherNames('Busch-Jäger',registry).includes('ASCII Publisher'));
 // Existing corporate aliases and their configuration priority remain unchanged.
 assert.deepEqual(domainsFor('ABB Stotz',{'ABB Stotz':['specific.example'],ABB:['parent.example']}),['specific.example']);
 assert.deepEqual(domainsFor('ABB Stotz',{ABB:['parent.example']}),['parent.example']);
 assert.deepEqual(domainsFor('Berker',{Berker:[]}),[]);
});

test('Unklare oder ungültige Administratorprofile werden nicht durch eingebaute Quellen ersetzt',()=>{
 for(const malformed of [{domains:['https://wrong.example']},{domains:['*.wrong.example']},{domains:['wrong.example'],allowAll:true},{domains:['wrong.example'],names:[1]}])assert.equal(trustedPage('Busch-Jäger','https://busch-jaeger.de',{'Busch-Jaeger':malformed}),false);
 assert.deepEqual(domainsFor('Eigene Marke',{'Eigene Marke':['own.example']}),['own.example']);
 assert.deepEqual(publisherNames('Eigene Marke',{'Eigene Marke':{domains:['own.example'],names:['Eigener Verlag']}}),['Eigene Marke','Eigener Verlag']);
});

test('PDF-Herstellerbeleg akzeptiert nur die bekannten Schreibvarianten, Artikel und Variante bleiben bindend',()=>{
 for(const {names}of groups){
  const target={listId:'devices',position:1,manufacturer:names[0],model:'TEST-4711',variant:'24 V',pageArticleConfirmed:true};
  const inspect=text=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,sourceLinked:true,targets:[target]});
  assert.equal(inspect(names[1]+'\nTyp: TEST-4711\nNennspannung: 24 V').state,'matched',names[0]);
  assert.equal(inspect('Anderer Hersteller\nTyp: TEST-4711\nNennspannung: 24 V').state,'unclear');
  assert.equal(inspect(names[1]+'\nTyp: TEST-4712\nNennspannung: 24 V').state,'unclear');
  assert.equal(inspect(names[1]+'\nTyp: TEST-4711\nNennspannung: 12 V').state,'unclear');
 }
});

test('Nur belegte Herkunftsänderung öffnet eine ältere Quellensperre; keine automatische Wiederholung anderer Fehler',()=>{
 const url='https://www.busch-jaeger.de/produkt';
 const record={outcome:'blocked',blockerCode:'MANUFACTURER_SOURCE_UNCONFIRMED',reason:'manufacturer_source_unconfirmed',sources:[url],publisherTrust:[{url,trusted:false}]};
 assert.equal(registryRetry(record,{manufacturer:'Busch-Jäger'}),true);
 assert.equal(registryRetry(record,{manufacturer:'Andere Marke'}),false);
 assert.equal(registryRetry({...record,publisherTrust:[{url,trusted:true}]},{manufacturer:'Busch-Jäger'}),false);
 assert.equal(registryRetry({...record,publisherTrust:undefined},{manufacturer:'Busch-Jäger'}),false);
 for(const reason of ['SOURCE_HTTP_ERROR 403','SOURCE_TIMEOUT','variant_not_confirmed','dimension_not_confirmed'])assert.equal(registryRetry({...record,reason},{manufacturer:'Busch-Jäger'}),false);
});
