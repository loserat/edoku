const crypto=require('node:crypto');
const {trustedPage}=require('./manufacturerSourcePolicy');
const {projectPageHtml}=require('./manufacturerPageService');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const fail=code=>{throw Object.assign(Error(code),{code});};
const canonical=raw=>{try{const u=new URL(raw);u.hash='';return u.href;}catch{fail('BROWSER_SOURCE_URL_INVALID');}};
function receiptFor(capture){return sha(JSON.stringify([capture.kind,capture.capturedAt,canonical(capture.pageUrl),canonical(capture.pdfUrl),capture.pdfSha256,projectPageHtml(capture.pageHtml)]));}
async function validateBrowserSource(capture,data,bytes,targets,extra,clock,{publicUrl=require('./mcpDocumentSourceService').assertPublicSource,allowExpired=false}={}){
 if(!Buffer.isBuffer(bytes)||bytes.subarray(0,5).toString()!=='%PDF-')fail('BROWSER_ORIGINAL_REQUIRED');
 if(sha(bytes)!==capture.pdfSha256)fail('BROWSER_SOURCE_HASH_MISMATCH');
 if(canonical(capture.pageUrl)!==canonical(data.manufacturerPageUrl)||canonical(capture.pdfUrl)!==canonical(data.sourceUrl))fail('BROWSER_SOURCE_URL_MISMATCH');
 const age=clock-Date.parse(capture.capturedAt);
 if(!Number.isFinite(age)||age < -300000||(!allowExpired&&age>86400000))fail('BROWSER_SOURCE_EXPIRED');
 if(!targets.every(t=>trustedPage(t.manufacturer,capture.pageUrl,extra)&&trustedPage(t.manufacturer,capture.pdfUrl,extra))||new URL(capture.pageUrl).origin!==new URL(capture.pdfUrl).origin)fail('BROWSER_SOURCE_PUBLISHER_UNCONFIRMED');
 if(Buffer.byteLength(capture.pageHtml)>12000||/<(?:script|iframe|form|input|object|embed)\b|\bon\w+\s*=|\b(?:cookie|authorization)\s*[:=]/i.test(capture.pageHtml))fail('BROWSER_SOURCE_CONTENT_INVALID');
 await publicUrl(capture.pageUrl);await publicUrl(capture.pdfUrl);
 const html=projectPageHtml(capture.pageHtml),receipt=receiptFor(capture);
 return {html,receipt,capturedAt:capture.capturedAt,assurance:'client_browser_observation',independentlyFetched:false,manualSourceReviewRequired:true};
}
module.exports={validateBrowserSource,receiptFor};
