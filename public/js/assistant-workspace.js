document.addEventListener('DOMContentLoaded', () => {
  const drawer = document.querySelector('[data-work-drawer]');
  let opener;
  let dirty = false;
  let interactionGeneration = 0;
  function show(content, trigger) {
    interactionGeneration++;
    opener = trigger; dirty = false;
    const settings = trigger?.dataset.workDetail === 'assistant-settings';
    const candidate = content instanceof HTMLIFrameElement && content.dataset.candidateReview === '1';
    const review = content instanceof HTMLIFrameElement && !candidate;
    drawer.classList.toggle('assistant-settings-dialog', settings);
    drawer.classList.toggle('assistant-review-dialog', review);
    drawer.classList.toggle('assistant-candidate-dialog', candidate);
    drawer.setAttribute('aria-label', settings ? 'Einstellungen' : candidate ? 'Kandidaten vergleichen' : review ? 'Datei einzeln prüfen' : 'Aufgabe bearbeiten');
    drawer.querySelector('.assistant-drawer-bar strong').textContent = settings ? 'Einstellungen' : candidate ? 'Auswahl prüfen' : review ? 'Datei prüfen' : 'Details';
    // Embedded same-origin reviews need the same Escape/dirty guard as the outer dialog.
    if (content instanceof HTMLIFrameElement) content.addEventListener('load', () => {
      let embedded;try { embedded=content.contentDocument; } catch { return; }
      embedded?.addEventListener('keydown', event => {
        if(event.key!=='Escape'||event.defaultPrevented||!drawer.open)return;
        event.preventDefault();
        if(drawer.dispatchEvent(new Event('cancel',{cancelable:true})))drawer.close();
      });
    });
    const slot = drawer.querySelector('[data-drawer-content]'); slot.replaceChildren(content);
    drawer.showModal(); drawer.querySelector('[data-close-drawer]').focus();
  }
  document.addEventListener('click', event => {
    if(event.target.closest('[data-review-start]')){event.preventDefault();nextReview('')?.click();return;}
    const detail = event.target.closest('[data-work-detail]');
    if (detail && drawer) { const template = document.getElementById(detail.dataset.workDetail); if (template) show(template.content.cloneNode(true), detail); }
    const candidateLink=event.target.closest('a[data-candidate-choice]');
    if(candidateLink&&drawer&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&event.button===0){
      event.preventDefault();const frame=document.createElement('iframe');frame.title='Artikel oder Quelle klären';frame.dataset.candidateReview='1';const url=new URL(candidateLink.href,location.href);url.searchParams.set('panel','1');frame.src=url.href;show(frame,candidateLink);
    }
    const link = event.target.closest('a[href*="/dateien/"]');
    if (link && drawer && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.button === 0 && /\/assistent\/auftraege\/[^/]+\/dateien\/[^/?]+$/.test(new URL(link.href).pathname)) {
      event.preventDefault(); const frame = document.createElement('iframe'); frame.title = 'Datei einzeln prüfen'; frame.className = 'assistant-review-frame'; frame.src = link.href + (link.search ? '&' : '?') + 'panel=1'; show(frame, link);
    }
    if (event.target.closest('[data-close-drawer]') && (!dirty || confirm('Ungespeicherte Eingaben verwerfen?'))) { dirty = false; drawer.close(); }
  });
  document.addEventListener('input', event => { if (drawer?.contains(event.target) && event.target.closest('form')) { dirty = true; interactionGeneration++; } });
  document.addEventListener('submit', () => { dirty = false; });
  window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
  drawer?.addEventListener('cancel', event => { if (dirty && !confirm('Ungespeicherte Eingaben verwerfen?')) event.preventDefault(); else dirty = false; });
  drawer?.addEventListener('close', () => {
    // Das native close-Ereignis kann erst nach einem erneuten showModal ankommen.
    if(drawer.open)return;
    drawer.querySelector('[data-drawer-content]').replaceChildren(); opener?.focus();
  });
  let refreshSequence=0;
  async function refreshWorkspace() {
    const target=document.querySelector('[data-workspace-content]');if(!target)return;
    const sequence=++refreshSequence,url=new URL(location.href),search=target.querySelector('[data-work-search]')?.value||'',fileSearch=target.querySelector('[data-file-search]')?.value||'',listScroll=target.querySelector('.assistant-task-list')?.scrollTop||0;
    url.searchParams.set('fragment','workspace');
    try {
      const response=await fetch(url,{credentials:'same-origin',redirect:'error',headers:{Accept:'application/json'}}),value=await response.json();
      if(sequence!==refreshSequence)return;
      const updates=document.querySelector('[data-assistant-updates]');
      if(!response.ok||!value.ok||value.projectId!==updates?.dataset.projectId)throw Error();
      target.innerHTML=value.html;
      const navigationUpdate=target.querySelector('template[data-assistant-navigation-update]');
      const navigation=document.querySelector('body > [data-assistant-navigation]');
      if(navigationUpdate&&navigation){
        const fresh=navigationUpdate.content.querySelector('[data-assistant-navigation]');
        if(fresh)navigation.replaceChildren(...fresh.childNodes);
        navigationUpdate.remove();
      }
      const input=target.querySelector('[data-work-search]');if(input)input.value=search;
      const files=target.querySelector('[data-file-search]');if(files){files.value=fileSearch;files.dispatchEvent(new Event('input',{bubbles:true}));}
      if(updates){updates.dataset.updatedAt=value.viewVersion;updates.hidden=true;}
      apply();
      const list=target.querySelector('.assistant-task-list');if(list)list.scrollTop=listScroll;
      return true;
    } catch {
      const updates=document.querySelector('[data-assistant-updates]');
      if(updates){updates.hidden=false;updates.querySelector('[data-assistant-update-text]').textContent='Entscheidung gespeichert. Die Übersicht bitte über „Neuen Stand laden“ aktualisieren.';}
      return false;
    }
  }
  function decisionFeedback(text) {
    const feedback=document.querySelector('[data-decision-feedback]');
    if(feedback){feedback.textContent=text;feedback.hidden=false;}
  }
  function nextCandidate(finishedPath) {
    return [...document.querySelectorAll('a[data-candidate-choice][data-choice-state="pending"]')]
      .find(link=>!link.closest('[hidden]')&&new URL(link.href,location.href).pathname!==finishedPath);
  }
  function nextReview(finishedPath) {
    const next=[...document.querySelectorAll('a[data-review-entry][data-review-state="pending"]')]
      .find(link=>!link.closest('[hidden]')&&new URL(link.href,location.href).pathname!==finishedPath);
    return next || (document.querySelector('[data-file-list]') ? null : nextCandidate(finishedPath));
  }
  const canContinue = generation => generation === interactionGeneration && !dirty && !drawer?.open;
  document.addEventListener('submit',async event=>{
    const form=event.target.closest('form[data-assistant-answer]');
    if(!form)return;
    event.preventDefault();
    if(form.dataset.saving==='1')return;
    form.dataset.saving='1';
    const buttons=[...form.querySelectorAll('button')];buttons.forEach(button=>button.disabled=true);
    const feedback=form.querySelector('[data-answer-feedback]');if(feedback)feedback.hidden=true;
    try{
      const response=await fetch(form.action,{method:'POST',credentials:'same-origin',headers:{Accept:'application/json'},body:new URLSearchParams(new FormData(form))}),result=await response.json();
      if(!response.ok||!result.ok||result.projectId!==document.querySelector('[data-assistant-updates]')?.dataset.projectId)throw Error(result.message||'Die Antwort konnte nicht gespeichert werden. Bitte lade den aktuellen Stand.');
      dirty=false;drawer?.close();
      const refreshed=await refreshWorkspace();
      decisionFeedback('Antwort gespeichert. Der nächste offene Punkt kann bearbeitet werden.');
      if(refreshed){
        const next=[...document.querySelectorAll('[data-work-row][data-kind="question"] [data-work-detail]')].find(button=>!button.closest('[hidden]'))||nextCandidate('');
        next?.click();
      }
    }catch(error){
      dirty=true;
      if(feedback){feedback.textContent=error.message;feedback.hidden=false;feedback.focus();}
      buttons.forEach(button=>button.disabled=false);
    }finally{form.dataset.saving='0';}
  });
  window.addEventListener('message', async event => {
    if(event.origin!==location.origin||event.source!==drawer?.querySelector('iframe')?.contentWindow)return;
    if(event.data?.type==='edoku-review-dirty'){dirty=Boolean(event.data.dirty);if(dirty)interactionGeneration++;return;}
    if(event.data?.type==='edoku-candidate-saved'){
      const updates=document.querySelector('[data-assistant-updates]');if(event.data.projectId!==updates?.dataset.projectId)return;
      const current=drawer.querySelector('iframe')?.src;
      const finishedPath=current?new URL(current,location.href).pathname:'';
      dirty=false;drawer.close();
      const generation=interactionGeneration;
      const refreshed=await refreshWorkspace();
      decisionFeedback(event.data.applicationBlocked===true?'Auswahl gespeichert. Bestehende Verknüpfungen müssen noch technisch geklärt werden.':event.data.outcome==='unknown'?'Antwort „Weiß ich nicht“ gespeichert.':event.data.outcome==='none'?'Gespeichert: Keiner der Vorschläge passt.':'Zuordnung gespeichert. Dateien werden separat geprüft.');
      if(refreshed&&event.data.requestNext===true&&canContinue(generation))nextReview(finishedPath)?.click();
      return;
    }
    if(event.data?.type==='edoku-review-saved'){
      const updates=document.querySelector('[data-assistant-updates]');
      if(event.data.projectId!==updates?.dataset.projectId)return;
      dirty=false;
      const current=drawer.querySelector('iframe')?.src;
      const finishedPath=current?new URL(current,location.href).pathname:'';
      if(event.data.queueComplete===true)drawer.close();
      const generation=interactionGeneration;
      const refreshed=await refreshWorkspace();
      if(refreshed&&event.data.queueComplete===true&&canContinue(generation))nextReview(finishedPath)?.click();
    }
  });
  document.addEventListener('change', event => {
    if (event.target.matches('[data-job-target]')) { const form = event.target.form; form.action = '/assistent/auftraege/' + encodeURIComponent(event.target.value) + '/ergaenzen'; form.elements.jobVersion.value = event.target.selectedOptions[0].dataset.version; }
  });
  const getRows=()=>[...document.querySelectorAll('[data-work-row]')];
  let filter = new URLSearchParams(location.search).get('aufgaben') || 'now';
  if (!['now','all','file','question','research','waiting'].includes(filter)) filter = 'now';
  function apply() {
    const rows=getRows(),query = document.querySelector('[data-work-search]')?.value.trim().toLocaleLowerCase('de') || '';
    rows.forEach(row => { row.hidden = !(filter === 'all' || (filter === 'now' ? row.dataset.kind !== 'waiting' : filter === 'research' ? ['source','article'].includes(row.dataset.kind) : row.dataset.kind === filter)) || !row.textContent.toLocaleLowerCase('de').includes(query); });
    document.querySelectorAll('[data-work-group]').forEach(group => {
      const count=[...group.querySelectorAll('[data-work-row]')].filter(row=>!row.hidden).length;
      group.hidden=count===0;
      group.querySelector('[data-group-count]').textContent=count;
    });
    const count = rows.filter(row => !row.hidden).length;
    const empty = document.querySelector('[data-work-empty]'); if (empty) empty.hidden = count > 0;
    document.querySelectorAll('nav [data-work-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.workFilter === filter)));
    document.querySelectorAll('[data-work-filter-select]').forEach(select=>{select.value=filter;});
  }
  document.addEventListener('click',event=>{const button=event.target.closest('[data-work-filter]');if(!button)return;filter=button.dataset.workFilter;const url=new URL(location.href);url.searchParams.set('aufgaben',filter);history.replaceState(null,'',url);apply();});
  document.addEventListener('change',event=>{if(!event.target.matches('[data-work-filter-select]'))return;filter=event.target.value;const url=new URL(location.href);url.searchParams.set('aufgaben',filter);history.replaceState(null,'',url);apply();});
  document.addEventListener('input',event=>{if(event.target.matches('[data-work-search]'))apply();});apply();
  // Links aus Aufgaben/Artikelstatus landen zuerst in dieser gemeinsamen Liste.
  const hash=location.hash||'';
  if(hash.startsWith('#review-')){
    const target=document.getElementById(hash.slice(1));
    if(target?.matches('[data-review-target]'))target.click();
  }
});
