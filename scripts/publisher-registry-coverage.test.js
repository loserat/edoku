const test=require('node:test'),assert=require('node:assert/strict');
const {domainsFor,trustedPage,samePublisher,publisherNames,registryRetry}=require('../services/manufacturerSourcePolicy');
const {matchDocument}=require('../services/productDocumentMatchingService');

const publishers=[
 ['DEHN',['dehn.de']],['Eltako',['eltako.com']],['Exsys',['exsys.de']],
 ['Glamox',['glamox.com']],['iGuzzini',['iguzzini.com']],
 ['Jean Müller',['jeanmueller.de','jeanmueller.com']],
 ['Merten',['se.com']],['REAN',['rean-connectors.com']],['Sommer cable',['sommercable.com']],['Phoenix',['phoenixcontact.com']]
];

test('Verifizierte Defaultpublisher vertrauen ausschließlich ihren registrierten HTTPS-Wurzeln',()=>{
 for(const [manufacturer,domains]of publishers){
  assert.deepEqual(domainsFor(manufacturer),domains,manufacturer);
  for(const domain of domains){
   const product='https://www.'+domain+'/product';
   assert.equal(trustedPage(manufacturer,product),true,manufacturer);
   assert.equal(samePublisher(manufacturer,product,'https://cdn.'+domain+'/original.pdf'),true);
   for(const url of ['https://'+domain+'.evil.example/x','https://evil.example/'+domain,'http://'+domain+'/x','https://user:pass@'+domain+'/x','https://'+domain+':444/x'])assert.equal(trustedPage(manufacturer,url),false,url);
   assert.equal(samePublisher(manufacturer,product,'https://distributor.example/original.pdf'),false);
  }
 }
 assert.deepEqual(domainsFor('Jean Mueller'),['jeanmueller.de','jeanmueller.com']);
 // No prefix expansion for these additions or arbitrary corporate sibling trust.
 for(const [manufacturer]of publishers)assert.deepEqual(domainsFor(manufacturer+' Unbekannte Marke'),[],manufacturer);
 assert.deepEqual(domainsFor('Phoenix Contact'),['phoenixcontact.com']);
 assert.equal(trustedPage('Merten','https://abb.com/produkt'),false);
 assert.equal(trustedPage('REAN','https://neutrik.com/produkt'),false);
 assert.equal(trustedPage('Glamox','https://iguzzini.com/produkt'),false);
});

test('Administratorprofile ersetzen neue Defaults und ausdrückliche Sperren bleiben wirksam',()=>{
 for(const [manufacturer,domains]of publishers){
  const config={[manufacturer]:{domains:['verified.example'],names:['Verified Publisher']}};
  assert.deepEqual(domainsFor(manufacturer,config),['verified.example']);
  assert.equal(trustedPage(manufacturer,'https://verified.example/product',config),true);
  for(const domain of domains)assert.equal(trustedPage(manufacturer,'https://'+domain+'/product',config),false);
  assert.deepEqual(domainsFor(manufacturer,{[manufacturer]:[]}),[]);
  assert.ok(publisherNames(manufacturer,config).includes('Verified Publisher'));
  assert.equal(trustedPage(manufacturer,'https://'+domains[0],{[manufacturer]:{domains:['*.invalid.example']}}),false);
 }
 assert.deepEqual(domainsFor('Jean Müller',{'Jean Mueller':[]}),[]);
 assert.ok(publisherNames('Merten').includes('Schneider Electric'));
 assert.ok(publisherNames('REAN').includes('Neutrik AG'));
 assert.ok(!publisherNames('Merten',{Merten:{domains:['verified.example'],names:[]}}).includes('Schneider Electric'));
 assert.ok(!publisherNames('REAN',{REAN:{domains:['verified.example'],names:['Custom']}}).includes('Neutrik AG'));
});

test('Publishervertrauen bestätigt allein weder Artikel noch PDF-Variante',()=>{
 for(const [manufacturer]of publishers){
  const target={listId:'synthetic',position:1,manufacturer,model:'TEST-4711',variant:'24 V',pageArticleConfirmed:true};
  const inspect=(text,t=target)=>matchDocument({pages:[{page:1,text}],totalPages:1,truncated:false,sourceLinked:true,targets:[t]});
  assert.equal(inspect(manufacturer+'\nTyp: TEST-4711\nNennspannung: 24 V').state,'matched',manufacturer);
  assert.equal(inspect(manufacturer+'\nAllgemeiner Katalog',{...target,pageArticleConfirmed:false}).state,'unclear');
  assert.equal(inspect(manufacturer+'\nTyp: TEST-4712\nNennspannung: 24 V').state,'unclear');
  assert.equal(inspect('Anderer Hersteller\nTyp: TEST-4711\nNennspannung: 24 V').state,'unclear');
  assert.equal(inspect(manufacturer+'\nTyp: TEST-4711\nNennspannung: 12 V').state,'unclear');
 }
 for(const [manufacturer,pdfName]of [['Merten','Schneider Electric'],['REAN','Neutrik AG'],['Jean Müller','Jean Mueller']]){
  const target={listId:'synthetic',position:1,manufacturer,model:'TEST-4711',pageArticleConfirmed:true};
  assert.equal(matchDocument({pages:[{page:1,text:pdfName+'\nTyp: TEST-4711'}],totalPages:1,truncated:false,sourceLinked:true,targets:[target]}).state,'matched');
 }
});

test('Neue Registry öffnet ausschließlich belegte frühere Vertrauenssperren',()=>{
 for(const [manufacturer,domains]of publishers){
  const url='https://'+domains[0]+'/product',record={outcome:'blocked',blockerCode:'MANUFACTURER_SOURCE_UNCONFIRMED',reason:'manufacturer_source_unconfirmed',sources:[url],publisherTrust:[{url,trusted:false}]};
  assert.equal(registryRetry(record,{manufacturer}),true);
  assert.equal(registryRetry(record,{manufacturer},{[manufacturer]:[]}),false);
  assert.equal(registryRetry({...record,publisherTrust:undefined},{manufacturer}),false);
  assert.equal(registryRetry({...record,publisherTrust:[{url,trusted:true}]},{manufacturer}),false);
  for(const blockerCode of ['PDF_LINK_UNCONFIRMED','ARTICLE_SOURCE_UNCONFIRMED','VARIANT_UNCONFIRMED'])assert.equal(registryRetry({...record,blockerCode},{manufacturer}),false);
 }
});
