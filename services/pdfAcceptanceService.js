const {PDFDocument,EncryptedPDFError}=require('pdf-lib');
async function inspectPdf(bytes){
 try{
  const pdf=await PDFDocument.load(bytes),pages=pdf.getPageCount();
  return pages>=1&&pages<=1000?{ok:true,pages}:{ok:false,reason:'PDF_PAGE_LIMIT'};
 }catch(error){
  // pdf-lib's ES5 Error subclass does not preserve instanceof on all runtimes.
  const encrypted=error instanceof EncryptedPDFError||String(error?.message).startsWith('Input document to `PDFDocument.load` is encrypted.');
  return {ok:false,reason:encrypted?'PDF_ENCRYPTED':'PDF_INVALID'};
 }
}
module.exports={inspectPdf};
