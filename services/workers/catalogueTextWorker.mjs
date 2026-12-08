// Complete bounded text index, then the unchanged bounded geometric evidence
// budget. No OCR/rendering/network access and no full index text in the result.
import fs from 'node:fs/promises';import {createRequire} from 'node:module';
console.log=console.warn=console.error=()=>{};
try{
 const require=createRequire(import.meta.url),{getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const {INDEX_LIMITS:limit,CATALOGUE_POLICY,modelKey}=require('../catalogueVerificationService'),{hasIdentifier}=require('../productDocumentMatchingService'),{tableLines}=require('../pdfTableLayoutService');
 const targets=JSON.parse(process.argv[3]);if(!Array.isArray(targets)||!targets.length||targets.length>20)throw Error('CATALOGUE_TARGET_LIMIT');
 const bytes=new Uint8Array(await fs.readFile(process.argv[2]));if(bytes.length>15*1024*1024)throw Error('CATALOGUE_FILE_LIMIT');
 const base=require.resolve('pdfjs-dist/package.json').replace(/package\.json$/,'');
 const task=getDocument({data:bytes,verbosity:0,disableFontFace:true,useSystemFonts:false,isEvalSupported:false,enableXfa:false,useWasm:false,useWorkerFetch:false,standardFontDataUrl:base+'standard_fonts/',cMapUrl:base+'cmaps/',cMapPacked:true});
 const pdf=await task.promise,totalPages=pdf.numPages,pages=[],manufacturerMatched=targets.map(()=>false);let charsIndexed=0,pagesIndexed=0,evidenceChars=0,reason=null;
 const budget={cells:limit.cells,chars:limit.cellChars};
 if(totalPages>limit.pages)reason='CATALOGUE_PAGE_LIMIT';
 for(let n=1;!reason&&n<=totalPages;n++){
  const page=await pdf.getPage(n),content=await page.getTextContent();let text='';for(const item of content.items)if(typeof item.str==='string')text+=item.str+(item.hasEOL?'\n':' ');
  charsIndexed+=text.length;if(charsIndexed>limit.chars){reason='CATALOGUE_INDEX_LIMIT';page.cleanup();break;}pagesIndexed++;
  targets.forEach((target,i)=>{if((target.publisherNames||[target.manufacturer]).some(name=>hasIdentifier(text,name)))manufacturerMatched[i]=true;});
  const normalized=modelKey(text);
  if(targets.some(t=>normalized.includes(modelKey(t.model)))){
   if(pages.length>=limit.evidencePages||text.length>limit.pageChars||evidenceChars+text.length>limit.evidenceChars){reason='CATALOGUE_EVIDENCE_LIMIT';page.cleanup();break;}
   const layout=tableLines(content.items,budget);evidenceChars+=text.length;
   pages.push({page:n,text,tableLines:layout.lines,tableLayoutTruncated:layout.truncated,textTruncated:false});
   if(layout.truncated)reason='CATALOGUE_LAYOUT_LIMIT';
  }
  page.cleanup();
 }
 await task.destroy();
 const indexComplete=!reason&&pagesIndexed===totalPages;
 process.stdout.write(JSON.stringify({pages,totalPages,truncated:pages.length<totalPages||!indexComplete,
  ...(reason?{error:reason}:{}),catalogue:{policy:CATALOGUE_POLICY,indexComplete,pagesIndexed,charsIndexed,selectedPages:pages.map(p=>p.page),selectedTextComplete:indexComplete,manufacturerMatched,...(reason?{reason}:{})}}));
}catch(error){const code=/^CATALOGUE_[A-Z_]+$/.test(error.message)?error.message:'PDF_TEXT_UNAVAILABLE';process.stdout.write(JSON.stringify({pages:[],totalPages:0,truncated:true,error:code}));process.exitCode=1;}
