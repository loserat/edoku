// Only bounded text extraction. No rendering, system fonts, OCR or page images.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
console.log=console.warn=console.error=()=>{};
try{
 const extended=process.argv[3]==='bounded_full_pdf_v1',pageLimit=extended?64:12;
 const require=createRequire(import.meta.url),{getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const base=path.dirname(require.resolve('pdfjs-dist/package.json'));
 const data=new Uint8Array(await fs.readFile(process.argv[2]));
 const task=getDocument({data,verbosity:0,disableFontFace:true,useSystemFonts:false,isEvalSupported:false,enableXfa:false,useWasm:false,useWorkerFetch:false,standardFontDataUrl:path.join(base,'standard_fonts')+path.sep,cMapUrl:path.join(base,'cmaps')+path.sep,cMapPacked:true});
 const pdf=await task.promise,metadata=await pdf.getMetadata().catch(()=>({})),documentTitle=String(metadata.info?.Title||'').slice(0,200),pages=[],totalPages=pdf.numPages;let chars=0,truncated=false;
 const layoutBudget={cells:1200,chars:extended?90000:12000,...(extended?{rowCells:1200}:{})},layoutReader=require('../pdfTableLayoutService');
 if(extended&&totalPages>pageLimit){await task.destroy();process.stdout.write(JSON.stringify({pages:[],totalPages,truncated:true,error:'PDF_FULL_PAGE_LIMIT'}));process.exit(0);}
 for(let n=1;n<=Math.min(pdf.numPages,pageLimit)&&chars<90000;n++){
  const page=await pdf.getPage(n),content=await page.getTextContent();let text='';
  for(const item of content.items)if(typeof item.str==='string')text+=item.str+(item.hasEOL?'\n':' ');
  if(text.length>Math.min(12000,90000-chars))truncated=true;
  text=text.slice(0,Math.min(12000,90000-chars));chars+=text.length;const layout=layoutReader.tableLines(content.items,layoutBudget);if(extended&&layout.truncated)truncated=true;pages.push({page:n,text,tableLines:layout.lines,tableLayoutTruncated:layout.truncated});page.cleanup();
 }
 await task.destroy();process.stdout.write(JSON.stringify({pages,totalPages,documentTitle,truncated:truncated||pages.length<totalPages,...(extended?{extraction:{policy:'bounded_full_pdf_v1',complete:!truncated&&pages.length===totalPages,pageLimit,chars,tableCellLimit:1200,tableCharLimit:90000}}:{})}));
}catch(error){process.stderr.write(String(error.message||'PDF_TEXT_UNAVAILABLE').slice(0,300));process.stdout.write(JSON.stringify({error:'PDF_TEXT_UNAVAILABLE'}));process.exitCode=1;}
