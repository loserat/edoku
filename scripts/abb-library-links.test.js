const test=require('node:test'),assert=require('node:assert/strict');
const {pdfLinks,linkedPdf,pageEvidence,projectPageHtml,familyDocumentEvidence}=require('../services/manufacturerPageService');
const pageUrl='https://new.abb.com/products/de/2CSF204123R1400';
const sourceUrl='https://search.abb.com/library/Download.aspx?Action=Launch&DocumentID=9AKK106930A8027&DocumentPartId=&LanguageCode=en&LaunchParam=%23page%3D258';
const anchor=url=>`<a href="${url.replaceAll('&','&amp;')}">ABB Datenblatt</a>`;
const html=url=>`<main><h1>ABB F204 A-40/0,03-L</h1><p>Bestellnummer: 2CSF204123R1400</p>${anchor(url)}</main>`;

test('ABB Library: tatsächlich publizierten HTTPS-Wrapper nach HTML-Projektion entdecken, ohne URL-Erfindung',()=>{
 for(const body of [html(sourceUrl),projectPageHtml(html(sourceUrl))]){
  assert.deepEqual(pdfLinks(body,pageUrl),[{sourceUrl,label:'ABB Datenblatt'}]);
  assert.equal(linkedPdf(body,pageUrl,sourceUrl).linked,true);
  assert.equal(pageEvidence({html:body,pageUrl,sourceUrl,model:'F204 A-40/0,03-L'}).matched,true);
 }
});

test('ABB Library: nur publizierte Anker, keine Skript-/JSON-Endpunkte oder synthetischen Dokumentnummern',()=>{
 const body=`<main><h1>ABB F204 A-40/0,03-L</h1><script>${anchor(sourceUrl)}</script><script type="application/json">{"document":"${sourceUrl}"}</script><p>DocumentID: 9AKK106930A8027</p></main>`;
 assert.deepEqual(pdfLinks(body,pageUrl),[]);
 assert.equal(linkedPdf(body,pageUrl,sourceUrl).linked,false);
});

test('ABB Library: fremde Hosts, unsichere URLs, Credentials, fremde Ports und ähnliche Pfade sind keine Kandidaten',()=>{
 const rejected=[
  sourceUrl.replace('https:','http:'),
  sourceUrl.replace('search.abb.com','search.abb.com.example.org'),
  sourceUrl.replace('search.abb.com','unrelated.abb.com'),
  sourceUrl.replace('search.abb.com','user:secret@search.abb.com'),
  sourceUrl.replace('search.abb.com','search.abb.com:444'),
  sourceUrl.replace('/library/Download.aspx','/other/Download.aspx'),
  sourceUrl.replace('/library/Download.aspx','/library/Download.aspx/extra')
 ];
 for(const url of rejected)assert.deepEqual(pdfLinks(html(url),pageUrl),[],url);
});

test('ABB Library: keine mehrdeutigen/unerwarteten Parameter oder ungebundenen Weiterleitungswerte',()=>{
 const rejected=[
  sourceUrl+'&DocumentID=2CDC421005D0101',
  sourceUrl+'&documentid=2CDC421005D0101',
  sourceUrl+'&ACTION=Launch',
  sourceUrl+'&redirect=https%3A%2F%2Fother.example%2Fsheet.pdf',
  sourceUrl.replace('DocumentID=9AKK106930A8027','DocumentID='),
  sourceUrl.replace('DocumentID=9AKK106930A8027','DocumentID=..%2F..%2Fsecret'),
  sourceUrl.replace('DocumentID=9AKK106930A8027','DocumentID=https%3A%2F%2Fother.example'),
  sourceUrl.replace('DocumentID=9AKK106930A8027','DocumentID=12345678'),
  sourceUrl.replace('Action=Launch','Action=Execute'),
  sourceUrl.replace('LanguageCode=en','LanguageCode=%3Cscript%3E'),
  sourceUrl.replace('DocumentPartId=','DocumentPartId=..%2Fother'),
  sourceUrl.replace('LaunchParam=%23page%3D258','LaunchParam=javascript%3Aalert(1)')
 ];
 for(const url of rejected){
  assert.deepEqual(pdfLinks(html(url),pageUrl),[],url);
  assert.equal(linkedPdf(html(url),pageUrl,url).linked,false,url);
 }
});

test('ABB Library: entdeckter Link bestätigt weder einen Nachbartyp noch eine beliebige Familienzuordnung',()=>{
 const body=html(sourceUrl);
 for(const model of ['F204 A-63/0,03-L','F204 A-40/0,3-L','F204 AC-40/0,03-L','F204 A-40/0,03']){
  assert.equal(pageEvidence({html:body,pageUrl,sourceUrl,model}).matched,false,model);
 }
 const family='<h1>F200-L</h1><table><tr><th>Typ</th><th>Artikelnummer</th></tr><tr><td>F204 A-40/0,03-L</td><td>2CSF204123R1400</td></tr><tr><td>F204 A-63/0,03-L</td><td>2CSF204123R1630</td></tr></table>'+anchor(sourceUrl);
 assert.equal(pageEvidence({html:family,pageUrl,sourceUrl,model:'F204 A-40/0,03-L'}).matched,false);
 assert.equal(familyDocumentEvidence({html:family,pageUrl,sourceUrl,model:'F204 A-40/0,03-L',manufacturer:'ABB'}),null);
});

test('ABB Library: Endpunkterkennung umgeht keine PDF-Signatur oder private Redirects',async()=>{
 const {Readable}=require('node:stream');
 const {downloadResource}=require('../services/mcpDocumentSourceService');
 const response=(status,headers,body='')=>Object.assign(Readable.from([Buffer.from(body)]),{statusCode:status,headers});
 const lookup=async()=>[{address:'93.184.216.34',family:4}];
 await assert.rejects(downloadResource(sourceUrl,{lookup,request:async()=>response(200,{'content-type':'text/html'},'<html>Kein PDF</html>')}),{code:'SOURCE_NOT_PDF'});
 let calls=0;
 await assert.rejects(downloadResource(sourceUrl,{lookup,request:async()=>{calls++;return response(302,{location:'https://127.0.0.1/private.pdf'});}}),{code:'SOURCE_ADDRESS_BLOCKED'});
 assert.equal(calls,1);
});
