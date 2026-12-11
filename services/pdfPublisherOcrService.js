const {execFile}=require('node:child_process'),{promisify}=require('node:util'),path=require('node:path');
const run=promisify(execFile);let running=0;
async function extract(file,{publisherNames=[]}={}){
 if(running>=2)return null;running++;
 try{
  const names=publisherNames.filter(n=>typeof n==='string'&&n.length>=3&&n.length<=200).slice(0,30);
  const {stdout}=await run('python3',[path.join(__dirname,'workers/pdfPublisherOcrWorker.py'),file,JSON.stringify(names)],{timeout:18000,maxBuffer:16000,windowsHide:true});
  const d=JSON.parse(stdout);return d.policy==='bounded_pdf_issuer_ocr_v1'&&d.page===1&&!d.unavailable&&typeof d.text==='string'?d.text.slice(0,8000):null;
 }catch{return null;}finally{running--;}
}
module.exports={extract};
