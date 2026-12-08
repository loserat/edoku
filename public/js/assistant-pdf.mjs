import { getDocument, GlobalWorkerOptions } from "/assistent/viewer/pdf.mjs";
GlobalWorkerOptions.workerSrc = "/assistent/viewer/pdf.worker.mjs";
const disposers = [];
const dispose = () => { while(disposers.length) disposers.pop()(); };
async function initializeOnePreview(root) {
  const canvas=root.querySelector('canvas'),previous=root.querySelector('[data-pdf-previous]'),next=root.querySelector('[data-pdf-next]');
  const pageLabel=root.querySelector('[data-pdf-page]'),status=root.querySelector('[data-pdf-status]'),fit=root.querySelector('[data-pdf-fit]'),width=root.querySelector('[data-pdf-width]'),sheet=root.querySelector('.assistant-pdf-canvas');
  let pdf,loadingTask,renderTask,pageNumber=1,rendering=false,fitPage=root.dataset.pdfDefaultFit==='page',cancelled=false,resizeTimer,pendingRender=false;
  async function render() {
    if(!pdf||cancelled)return;
    if(rendering){pendingRender=true;return;}
    rendering=true;previous.disabled=true;next.disabled=true;
    try {
      const page=await pdf.getPage(pageNumber);if(cancelled)return;
      const natural=page.getViewport({scale:1});if(!natural.width||!natural.height)throw Error();
      const availableWidth=Math.max(1,Math.min(sheet.clientWidth-24,1300));
      const cssWidth=Math.max(1,fitPage?Math.min(availableWidth,Math.max(1,sheet.clientHeight-24)*natural.width/natural.height):availableWidth);
      const scale=Math.max(1,cssWidth)/natural.width,density=Math.min(window.devicePixelRatio||1,2,Math.sqrt(6000000/(natural.width*natural.height*scale*scale)));
      const viewport=page.getViewport({scale:scale*density});
      canvas.width=Math.max(1,Math.floor(viewport.width));canvas.height=Math.max(1,Math.floor(viewport.height));
      canvas.style.width=cssWidth+'px';canvas.style.height=natural.height*scale+'px';
      renderTask=page.render({canvasContext:canvas.getContext('2d'),viewport});await renderTask.promise;
      if(cancelled)return;
      pageLabel.textContent=`Seite ${pageNumber} von ${pdf.numPages}`;status.textContent='';root.dataset.pdfRendered='true';
    } catch {if(!cancelled)status.textContent='Diese Seite kann nicht angezeigt werden. Bitte die Datei separat öffnen und prüfen.';}
    finally {rendering=false;if(!cancelled){previous.disabled=pageNumber<=1;next.disabled=pageNumber>=pdf.numPages;if(pendingRender){pendingRender=false;resize();}}}
  }
  const resize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(render,150);};
  window.addEventListener('resize',resize);
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;observer?.observe(sheet);
  disposers.push(()=>{cancelled=true;clearTimeout(resizeTimer);window.removeEventListener('resize',resize);observer?.disconnect();renderTask?.cancel();loadingTask?.destroy().catch(()=>{});});
  previous.addEventListener('click',()=>{if(!rendering&&pageNumber>1){pageNumber--;sheet.scrollTop=0;render();}});
  next.addEventListener('click',()=>{if(!rendering&&pageNumber<pdf.numPages){pageNumber++;sheet.scrollTop=0;render();}});
  root.querySelectorAll('[data-pdf-jump]').forEach(button=>button.addEventListener('click',()=>{const n=Number(button.dataset.pdfJump);if(!rendering&&pdf&&Number.isInteger(n)&&n>=1&&n<=pdf.numPages){pageNumber=n;sheet.scrollTop=0;render();}}));
  function fitState(){if(width){fit?.setAttribute('aria-pressed',String(fitPage));width.setAttribute('aria-pressed',String(!fitPage));}}
  fit?.addEventListener('click',()=>{if(!rendering){fitPage=width?true:!fitPage;if(!width)fit.textContent=fitPage?'Seitenbreite':'Ganze Seite';fitState();sheet.scrollTop=0;render();}});
  width?.addEventListener('click',()=>{if(!rendering){fitPage=false;fitState();sheet.scrollTop=0;render();}});
  fitState();
  try {
    loadingTask=getDocument({url:root.dataset.pdfUrl,withCredentials:true,isEvalSupported:false,enableXfa:false,useWasm:false,standardFontDataUrl:'/assistent/viewer/fonts/',disableAutoFetch:true,disableStream:true,disableRange:true});
    pdf=await loadingTask.promise;const initial=Number(root.dataset.pdfInitialPage);if(Number.isInteger(initial)&&initial>=1&&initial<=pdf.numPages)pageNumber=initial;if(!cancelled)await render();
  } catch {if(!cancelled){pageLabel.textContent='Vorschau nicht verfügbar';status.textContent='PDF konnte nicht dargestellt werden. Bitte die Datei separat öffnen und prüfen.';}}
}
function initializePreview() { dispose(); return Promise.all([...document.querySelectorAll('[data-pdf-preview]')].map(initializeOnePreview)); }
document.addEventListener('edoku-review-dispose',()=>dispose());
document.addEventListener('edoku-review-replaced',initializePreview);
window.addEventListener('pagehide',()=>dispose(),{once:true});
initializePreview();
