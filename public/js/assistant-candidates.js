document.addEventListener('DOMContentLoaded',()=>{
 const host=document.querySelector('[data-candidate-project]');if(!host)return;
 for(const form of host.querySelectorAll('[data-candidate-form]'))form.addEventListener('submit',async event=>{
  event.preventDefault();const buttons=[...host.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  const error=host.querySelector('[data-candidate-error]');error.hidden=true;
  try{
   const response=await fetch(form.action,{method:'POST',credentials:'same-origin',headers:{Accept:'application/json'},body:new URLSearchParams(new FormData(form))}),result=await response.json();
   if(!response.ok||!result.ok)throw Error(result.message||'Auswahl konnte nicht gespeichert werden. Bitte neu laden.');
   host.querySelectorAll('[data-candidate-form]').forEach(f=>f.hidden=true);
   const saved=host.querySelector('[data-candidate-saved]');saved.textContent='Entscheidung gespeichert. Es wurde keine Datei freigegeben.';saved.hidden=false;
   if(window.parent!==window)window.parent.postMessage({type:'edoku-candidate-saved',projectId:host.dataset.candidateProject},location.origin);
  }catch(e){error.textContent=e.message;error.hidden=false;buttons.forEach(b=>b.disabled=false);}
 });
});
