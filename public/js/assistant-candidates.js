document.addEventListener('DOMContentLoaded',()=>{
 const host=document.querySelector('[data-candidate-project]');if(!host)return;
 const tabs=[...host.querySelectorAll('[data-candidate-tab]')];
 function selectTab(tab,focus=false){
  tabs.forEach(item=>{const selected=item===tab;item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;});
  host.querySelectorAll('[data-candidate-panel]').forEach(panel=>{panel.hidden=panel.dataset.candidatePanel!==tab.dataset.candidateTab;});
  if(focus)tab.focus();
 }
 tabs.forEach((tab,index)=>{
  tab.addEventListener('click',()=>selectTab(tab));
  tab.addEventListener('keydown',event=>{
   let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;
   event.preventDefault();selectTab(tabs[next],true);
  });
 });
 let saving=false;
 for(const form of host.querySelectorAll('[data-candidate-form]'))form.addEventListener('submit',async event=>{
  event.preventDefault();if(saving)return;saving=true;
  const buttons=[...host.querySelectorAll('[data-candidate-form] button')];buttons.forEach(button=>button.disabled=true);
  const error=host.querySelector('[data-candidate-error]');error.hidden=true;
  const fields=new FormData(form),outcome=fields.get('outcome');
  try{
   const response=await fetch(form.action,{method:'POST',credentials:'same-origin',headers:{Accept:'application/json'},body:new URLSearchParams(fields)}),result=await response.json();
   if(!response.ok||!result.ok)throw Error(result.message||'Die Zuordnung konnte nicht gespeichert werden. Bitte lade den aktuellen Stand.');
   host.querySelectorAll('[data-candidate-form]').forEach(item=>item.hidden=true);
   const statusLabel=outcome==='none'?'Gespeichert: Keiner passt.':outcome==='unknown'?'Gespeichert: Zuordnung unklar.':host.dataset.candidateKind==='document'?'Unterlage ausgewählt.':'Zuordnung bestätigt.';
   const detail=result.group?.application?.state==='blocked'?'Bestehende Dateibezüge müssen noch geklärt werden.':outcome==='unknown'?'Die Unsicherheit bleibt erhalten. Es wird nichts zugeordnet.':outcome==='none'?'Weitere belegte Alternativen bleiben offen.':'Die Herstellerunterlage wird getrennt geprüft. Es wurde keine Datei freigegeben.';
   const saved=host.querySelector('[data-candidate-saved]');saved.querySelector('[data-candidate-saved-title]').textContent=statusLabel;saved.querySelector('[data-candidate-saved-detail]').textContent=detail;saved.hidden=false;saved.focus();
   if(window.parent!==window)window.parent.postMessage({type:'edoku-candidate-saved',projectId:host.dataset.candidateProject,groupId:host.dataset.candidateGroup,outcome,statusLabel,applicationBlocked:result.group?.application?.state==='blocked',requestNext:true},location.origin);
  }catch(e){error.textContent=e.message;error.hidden=false;error.focus();buttons.forEach(button=>button.disabled=false);}
  finally{saving=false;}
 });
});
