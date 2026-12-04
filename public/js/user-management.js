document.addEventListener('DOMContentLoaded', () => {
  const workspace = document.querySelector('[data-user-workspace]');
  if (workspace) {
    const isAdmin = Boolean(workspace.querySelector('[data-user-view-panel="accounts"]'));
    function selectView(key) {
      key = isAdmin && key === 'accounts' ? 'accounts' : 'profile';
      document.querySelectorAll('[data-user-modal]:not([hidden])').forEach(modal=>modal.querySelector('[data-user-modal-close]')?.click());
      workspace.querySelectorAll('[data-user-view-panel]').forEach(panel=>{panel.hidden=panel.dataset.userViewPanel!==key;});
      workspace.querySelectorAll('[data-user-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.userView===key)));
    }
    function fromHash() { selectView(['#ersteller','#mein-profil'].includes(location.hash) ? 'profile' : 'accounts'); }
    workspace.querySelectorAll('[data-user-view]').forEach(button=>button.addEventListener('click',()=>{
      selectView(button.dataset.userView);history.replaceState(history.state,'','#'+(button.dataset.userView==='profile'?'mein-profil':'benutzer'));
    }));
    document.querySelector('[data-settings-tab="benutzer"]')?.addEventListener('click',()=>selectView('accounts'));
    window.addEventListener('hashchange',fromHash);fromHash();
  }
  function editTab(modal,key,focus=false) {
    modal.querySelectorAll('[data-user-edit-tab]').forEach(button=>{const active=button.dataset.userEditTab===key;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;if(active&&focus)button.focus();});
    modal.querySelectorAll('[data-user-edit-panel]').forEach(panel=>{panel.hidden=panel.dataset.userEditPanel!==key;});
  }
  document.querySelectorAll('[data-user-edit-tab]').forEach(button=>{
    button.addEventListener('click',()=>editTab(button.closest('[data-user-modal]'),button.dataset.userEditTab));
    button.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();editTab(button.closest('[data-user-modal]'),event.key==='Home'?'profile':event.key==='End'?'access':button.dataset.userEditTab==='profile'?'access':'profile',true);});
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-user-modal-open]');if(!button)return;
    const modal=[...document.querySelectorAll('[data-user-modal]')].find(item=>item.dataset.userModal===button.dataset.userModalOpen);
    if(modal?.querySelector('[data-user-edit-tab]')){editTab(modal,'profile');(modal.querySelector('[data-managed-profile-form] input[name="name"]') || modal.querySelector('[data-user-edit-tab="profile"]'))?.focus();}
  });
  document.querySelectorAll('[data-own-profile-form]').forEach(form=>form.addEventListener('reset',()=>{form.querySelector('[data-profile-save-error]').hidden=true;}));
  document.querySelectorAll('[data-own-profile-form],[data-managed-profile-form]').forEach(form=>form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(form.getAttribute('aria-busy')==='true'||!form.reportValidity())return;
    if(document.querySelector('meta[name=edoku-user-role]')?.content==='viewer')return;
    const error=form.querySelector('[data-profile-save-error]'),modal=form.closest('[data-user-modal]');
    const body=new URLSearchParams(new FormData(form));
    const controls=[...form.querySelectorAll('input,button,select,textarea'),...(modal?[...modal.querySelectorAll('[data-user-modal-close],[data-user-edit-tab]')]:[])].map(control=>[control,control.disabled]);
    form.setAttribute('aria-busy','true');controls.forEach(([control])=>{control.disabled=true;});error.hidden=true;
    try{
      const response=await fetch(form.action,{method:'POST',credentials:'same-origin',redirect:'error',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(20000)});
      const result=await response.json();if(!response.ok||!result.ok)throw Error(result.error||'Profil konnte nicht gespeichert werden.');
      window.location.assign('/einstellungen?success='+encodeURIComponent(result.message||'Profil gespeichert.')+(form.hasAttribute('data-own-profile-form')?'#mein-profil':'#benutzer'));
    }catch(reason){error.textContent=['TimeoutError','AbortError'].includes(reason.name)?'Keine vollständige Antwort. Bitte vor erneutem Speichern den aktuellen Stand prüfen.':reason.message;error.hidden=false;}
    finally{form.setAttribute('aria-busy','false');controls.forEach(([control,disabled])=>{control.disabled=disabled;});}
  }));
  const host = document.querySelector('[data-user-management]');
  if (!host) return;
  const search = host.querySelector('[data-users-search]');
  const rows = [...host.querySelectorAll('[data-user-row]')];
  const filters = [...host.querySelectorAll('[data-users-filter]')];
  let filter = 'all';
  function applyFilter() {
    const query = search.value.trim().toLocaleLowerCase('de-DE');
    let visible = 0;
    for (const row of rows) {
      const text = [row.querySelector('[data-user-name]').textContent, row.querySelector('[data-user-login]').textContent, row.querySelector('[data-user-contact]')?.textContent || '', row.dataset.userAlias || ''].join(' ').toLocaleLowerCase('de-DE');
      row.hidden = !(text.includes(query) && (filter === 'all' || row.dataset.userStatus === filter));
      if (!row.hidden) visible++;
    }
    host.querySelector('[data-users-empty]').hidden = visible > 0;
    host.querySelector('[data-users-result]').textContent = `${visible} von ${rows.length} Konten`;
  }
  search.addEventListener('input', applyFilter);
  for (const button of filters) button.addEventListener('click', () => {
    filter = button.dataset.usersFilter;
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    applyFilter();
  });
  const registration = host.querySelector('[data-registration-form]');
  const toggle = registration.elements.selfRegistrationEnabled;
  const save = registration.querySelector('button[type="submit"]');
  const initial = toggle.checked;
  save.disabled = true;
  toggle.addEventListener('change', () => { save.disabled = toggle.checked === initial; });
  const url = new URL(location.href), editUser = url.searchParams.get('editUser');
  if (editUser) {
    const trigger = [...host.querySelectorAll('[data-user-modal-open]')].find(button=>button.dataset.userModalOpen===editUser);
    if (trigger) trigger.click();
    url.searchParams.delete('editUser');history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  }

});
