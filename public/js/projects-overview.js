document.addEventListener('DOMContentLoaded',()=>{
  const root=document.querySelector('[data-projects-overview]');if(!root)return;
  if(location.hash==='#projekt-archiv'){location.replace('/projekte?ansicht=projekt#projekt-archiv');return;}
  const rows=[...root.querySelectorAll('[data-project-row]')],filters=[...root.querySelectorAll('[data-project-filter]')];
  const search=root.querySelector('[data-project-search]'),states=new Map();let filter=['aktiv','archiviert'].includes(root.dataset.projectInitialFilter)?root.dataset.projectInitialFilter:'all',page=0,queue=[],active=0;
  function apply(row,value){
    const status=row.querySelector('[data-project-status]'),meter=row.querySelector('[data-project-meter]');
    status.dataset.state=value.state;
    row.querySelector('[data-project-status-label]').textContent=value.percent===null?value.label:`${value.label} · ${value.percent} %`;
    meter.hidden=value.percent===null;
    if(value.percent!==null){meter.setAttribute('aria-valuenow',String(value.percent));row.querySelector('[data-project-fill]').style.width=value.percent+'%';}
    else meter.removeAttribute('aria-valuenow');
    row.querySelector('[data-project-open]').textContent=value.state==='scope_open'?'Dokumentationsumfang noch offen':`${value.missingInformation} Angaben · ${value.missingDocuments} Unterlagen`;
    row.querySelector('[data-project-review]').textContent=value.pendingFiles?`${value.pendingFiles} ${value.pendingFiles===1?'Datei':'Dateien'} prüfen`:'';
    row.querySelector('[data-project-questions]').textContent=value.openQuestions?`${value.openQuestions} ${value.openQuestions===1?'Rückfrage':'Rückfragen'}`:'';
    const assistant=row.querySelector('[data-project-assistant]');assistant.value=value.pendingFiles?'dateien':'assistent';assistant.textContent=value.pendingFiles?'Dateien prüfen':'Doku-Assistent';
  }
  function pump(){
    while(active<2&&queue.length){
      const row=queue.shift();if(row.hidden||states.has(row))continue;
      const ticket={};states.set(row,ticket);active++;row.setAttribute('aria-busy','true');
      (async()=>{
        try{
          const response=await fetch('/projekte/'+encodeURIComponent(row.dataset.projectId)+'/status',{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.timeout(60000)});
          const value=await response.json();if(!response.ok||value.ok!==true||value.projectId!==row.dataset.projectId)throw Error('Status nicht verfügbar');
          if(value.percent!==null&&(!Number.isFinite(value.percent)||value.percent<0||value.percent>100))throw Error('Ungültiger Fortschritt');
          if(states.get(row)===ticket)apply(row,value);
        }catch{
          if(states.get(row)===ticket){row.querySelector('[data-project-status]').dataset.state='error';row.querySelector('[data-project-status-label]').textContent='Status nicht verfügbar';row.querySelector('[data-project-meter]').hidden=true;}
        }finally{if(states.get(row)===ticket)row.setAttribute('aria-busy','false');active--;pump();}
      })();
    }
  }
  function render(){
    const text=search.value.trim().toLocaleLowerCase('de');
    const matching=rows.filter(row=>(filter==='all'||row.dataset.projectState===filter)&&row.dataset.projectSearchText.includes(text));
    const pages=Math.max(1,Math.ceil(matching.length/12));page=Math.min(page,pages-1);const visible=matching.slice(page*12,page*12+12);
    rows.forEach(row=>{row.hidden=!visible.includes(row);});
    root.querySelector('[data-project-empty]').hidden=matching.length>0;
    root.querySelector('[data-project-count]').textContent=`${matching.length} ${matching.length===1?'Projekt':'Projekte'}`;
    root.querySelector('[data-project-page]').textContent=`${page+1} / ${pages}`;
    root.querySelector('[data-project-previous]').disabled=page===0;root.querySelector('[data-project-next]').disabled=page===pages-1;
    queue=visible.filter(row=>!states.has(row));pump();
  }
  filters.forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.projectFilter;page=0;filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));render();}));
  search.addEventListener('input',()=>{page=0;render();});
  root.querySelector('[data-project-previous]').addEventListener('click',()=>{page--;render();});
  root.querySelector('[data-project-next]').addEventListener('click',()=>{page++;render();});
  root.querySelector('[data-project-refresh]').addEventListener('click',()=>{states.clear();rows.forEach(row=>{row.querySelector('[data-project-status-label]').textContent='Wird ermittelt …';row.querySelector('[data-project-meter]').hidden=true;row.querySelector('[data-project-status]').removeAttribute('data-state');row.querySelector('[data-project-open]').textContent='—';row.querySelector('[data-project-review]').textContent='';row.querySelector('[data-project-questions]').textContent='';const assistant=row.querySelector('[data-project-assistant]');assistant.value='assistent';assistant.textContent='Doku-Assistent';});render();});
  render();
});
