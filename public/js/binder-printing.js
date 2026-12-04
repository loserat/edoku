document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('[data-binder-printing]'); if (!form) return;
  const layouts=JSON.parse(form.dataset.layouts),project=JSON.parse(form.dataset.project),pages=Number(form.dataset.pages)||0;
  const countInput=form.elements.ordnerAnzahl,capacity=form.elements.seitenProOrdner,svg=form.querySelector('[data-binder-sheet]'),labels=form.querySelector('[data-binder-labels]');
  const savedCapacity=document.createElement('input');savedCapacity.type='hidden';savedCapacity.name='seitenProOrdner';form.append(savedCapacity);
  let sheet=0,mode=form.elements.anzahlModus.value,manualCount=countInput.value;
  let zoom=null,currentScale=1,previewPlan=null,previewKey='';
  const stage=form.querySelector('.binder-paper-stage'),canvas=form.querySelector('[data-binder-canvas]');
  let initialManualCount=countInput.defaultValue,submitting=false;
  let logoReady=false;const logo=new Image();
  const measure=document.createElement('canvas').getContext('2d');
  const skipped=new Set();let selectedFormat=form.elements.format.value;
  const create=(name,attrs,text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',name);Object.entries(attrs).forEach(([key,value])=>node.setAttribute(key,String(value)));if(text!==undefined)node.textContent=text;return node;};
  function resizePreview(){
    if(submitting)return;
    if(!previewPlan||stage.clientWidth<1||stage.clientHeight<1)return;
    const width=Math.max(1,stage.clientWidth-16),height=Math.max(1,stage.clientHeight-16);
    currentScale=typeof zoom==='number'?zoom:Math.min(2,Math.max(0.1,Math.min(width/previewPlan.width,height/previewPlan.height)));
    svg.style.width=`${previewPlan.width*currentScale}px`;svg.style.height=`${previewPlan.height*currentScale}px`;
    canvas.style.width=`${Math.max(width,previewPlan.width*currentScale)}px`;canvas.style.height=`${Math.max(height,previewPlan.height*currentScale)}px`;
    form.querySelector('[data-binder-zoom-out]').disabled=currentScale<=0.25;
    form.querySelector('[data-binder-zoom-in]').disabled=currentScale>=4;
  }
  function update() {
    if(submitting)return;
    const nextMode=form.elements.anzahlModus.value;
    if (nextMode!==mode) { if(nextMode==='manuell')countInput.value=manualCount;else manualCount=countInput.value;mode=nextMode; }
    countInput.readOnly=mode==='auto';capacity.disabled=mode!=='auto';form.querySelector('[data-binder-capacity]').hidden=mode!=='auto';
    savedCapacity.disabled=mode==='auto';const capacityNumber=Number(capacity.value);savedCapacity.value=Number.isInteger(capacityNumber)&&capacityNumber>=1&&capacityNumber<=5000?capacity.value:capacity.defaultValue;
    if(mode==='auto')countInput.value=Math.max(1,Math.ceil(pages/Math.max(1,Number(capacity.value)||80)));else manualCount=countInput.value;
    const valid=form.checkValidity()&&Number(countInput.value)<=999;form.querySelector('[data-binder-validation]').hidden=valid;form.querySelector('button[type=submit]').disabled=!valid;
    const count=Math.max(1,Math.min(999,Math.trunc(Number(countInput.value)||1))),layout=layouts.find(l=>l.key===form.elements.format.value)||layouts[0];
    if(selectedFormat!==layout.key){skipped.clear();sheet=0;selectedFormat=layout.key;}
    const assigned=new Map();let lastSlot=0;
    for(let slot=0;assigned.size<count;slot++){if(skipped.has(slot))continue;assigned.set(slot,assigned.size);lastSlot=slot;}
    const sheets=Math.floor(lastSlot/layout.rowsPerPage)+1,visibleSheets=Math.max(sheets,skipped.size?Math.floor(Math.max(...skipped)/layout.rowsPerPage)+1:1);
    form.elements.ausgelasseneFelder.value=JSON.stringify([...skipped].sort((a,b)=>a-b));
    const focusedSlot=document.activeElement?.getAttribute('data-binder-slot');
    sheet=Math.max(0,Math.min(sheet,visibleSheets-1));
    const direction=form.elements.textausrichtung.value==='quer'?'quer':'laengs',key=`${layout.key}/${direction}`;
    if(previewKey!==key){zoom=null;previewKey=key;stage.scrollTo(0,0);}
    previewPlan=BinderLabelLayout.previewLayout(layout,direction==='quer');
    svg.setAttribute('viewBox',`0 0 ${previewPlan.width} ${previewPlan.height}`);labels.replaceChildren();
    form.querySelector('[data-binder-selection]').hidden=skipped.size===0;
    form.querySelector('[data-binder-preview-info]').textContent=`A4 · ${previewPlan.width>previewPlan.height?'Querformat · Leseansicht':'Hochformat'}`;
    const enabled=name=>form.elements[name].checked;
    const title=enabled('showProjektname')?project.name:(project.number||project.client||project.property||'Dokumentation');
    const details=[enabled('showProjektnummer')?project.number:'',enabled('showAuftraggeber')?project.client:'',enabled('showLiegenschaft')?project.property:'',enabled('showBaumassnahme')?project.measure:''].filter(Boolean).join(' | ');
    const fields=[['showProjektnummer','Projektnummer',project.number],['showLiegenschaft','Liegenschaft',project.property],['showAuftraggeber','Auftraggeber',project.client],['showBaumassnahme','Baumaßnahme',project.measure]].filter(([key])=>enabled(key));
    for (const p of previewPlan.positions) {
      const row=p.row,slot=sheet*layout.rowsPerPage+row,index=assigned.get(slot),filled=index!==undefined,excluded=skipped.has(slot);
      const field=create('g',{'data-binder-slot':slot,role:'checkbox',tabindex:0,'aria-checked':String(!excluded),'aria-label':`Bogen ${sheet+1}, Feld ${row+1}${excluded?': bleibt leer':filled?`: Ordner ${index+1}`:': verfügbar'}`});
      field.append(create('rect',{x:p.x,y:p.y,width:p.width,height:p.height,fill:excluded?'#f1f5f9':filled?'#eff8ff':'#fff',stroke:excluded?'#94a3b8':'#60a5fa','stroke-width':1,...(excluded?{'stroke-dasharray':'4 4'}:{})}));
      field.append(create('text',{x:p.x+9,y:p.y+13,'font-family':'Arial, sans-serif','font-size':8,fill:excluded?'#64748b':'#1d4ed8'},`${excluded?'−':'✓'} ${row+1}`));
      if(p.cutout){
        const hole=create('circle',{cx:p.x+p.cutout.x,cy:p.y+p.cutout.y,r:p.cutout.radius,fill:'#fff',stroke:'#94a3b8','stroke-width':0.8,'stroke-dasharray':'3 3','data-binder-cutout':''});
        hole.append(create('title',{},'Griffloch · bleibt unbedruckt'));field.append(hole);
      }
      labels.append(field);
      if(!filled){field.append(create('text',{x:p.x+p.width/2,y:p.y+p.height/2,'text-anchor':'middle','font-family':'Arial, sans-serif','font-size':11,fill:'#64748b'},excluded?'Leer lassen':'Frei'));continue;}
      const spec=layout.labelLayouts[direction][logoReady&&enabled('showLogo')?'mitLogo':'ohneLogo'];
      const group=create('g',{transform:`translate(${p.x+(spec.previewOrigin?.x??p.width/2)} ${p.y+(spec.previewOrigin?.y??p.height/2)})`,'font-family':'Helvetica, Arial, sans-serif','data-binder-content':''});
      if(spec.logo)group.append(create('image',{...spec.logo,href:form.dataset.logoUrl,preserveAspectRatio:'xMidYMid meet'}));
      const drawText=(region,value,bold=false,color='#111827')=>{
        measure.font=`${bold?'bold ':''}${region.size}px Arial`;
        const lines=[];let line='';
        for(const paragraph of String(value).split('\n')) {
          if(line){lines.push(line);line='';}
          for(const char of paragraph){if(line&&measure.measureText(line+char).width>region.width){lines.push(line);line='';}line+=char;}
          lines.push(line);line='';
        }
        const max=Math.max(1,Math.floor(region.height/(region.size*1.25))),visible=lines.slice(0,max);
        if(lines.length>max)visible[max-1]=visible[max-1].slice(0,-1)+'…';
        const text=create('text',{'font-size':region.size,'font-weight':bold?600:400,fill:color,'text-anchor':'middle'});
        visible.forEach((value,i)=>text.append(create('tspan',{x:region.x+region.width/2,y:region.y+region.size+i*region.size*1.25},value)));
        group.append(text);
      };
      drawText(spec.heading,'DOKUMENTATION',false,'#64748b');
      drawText(spec.title,title,true);
      if(spec.table){
        const t=spec.table;group.append(create('rect',{...t,fill:'none',stroke:'#94a3b8','stroke-width':0.65,'data-binder-table':''}));
        const line=y=>group.append(create('line',{x1:t.x,x2:t.x+t.width,y1:y,y2:y,stroke:'#94a3b8','stroke-width':0.65}));
        spec.tableLines.forEach(line);
        BinderLabelLayout.tableRows(spec,fields.map(([,label,value])=>({label,value}))).forEach(row=>{
          if(row.separator!==null)line(row.separator);
          drawText(row.labelRegion,row.label,false,'#64748b');
          if(row.value!=null&&row.value!=='')drawText(row.valueRegion,row.value,false,'#334155');
        });
      }else{
        group.append(create('line',{x1:spec.heading.x,x2:spec.heading.x+spec.heading.width,y1:spec.heading.y+spec.heading.height+5,y2:spec.heading.y+spec.heading.height+5,stroke:'#cbd5e1','stroke-width':0.6}));
        drawText(spec.details,details,false,'#475569');
      }

      if(enabled('showOrdnernummer'))drawText(spec.number,count>1?`Ordner ${index+1} / ${count}`:'Dokumentationsordner',true);
      if(enabled('showFormatHint'))drawText(spec.format,layout.label,false,'#64748b');
      field.append(group);
    }
    if(focusedSlot!==null&&focusedSlot!==undefined)labels.querySelector(`[data-binder-slot="${focusedSlot}"]`)?.focus({preventScroll:true});
    form.querySelector('[data-binder-format-info]').textContent=`${layout.label} · ${layout.rowsPerPage} Rücken je Bogen${layout.cutout?' · Griffloch bleibt frei':''}`;
    form.querySelector('[data-binder-summary]').textContent=`${count} Ordner · ${sheets} ${sheets===1?'A4-Bogen':'A4-Bögen'}`;
    form.querySelector('[data-binder-page]').textContent=`Bogen ${sheet+1} von ${visibleSheets}`;
    form.querySelector('[data-binder-selection]').textContent=skipped.size?`${skipped.size} ${skipped.size===1?'Feld bleibt':'Felder bleiben'} leer · nur für diesen Druckauftrag`:'Alle Felder nutzbar';
    form.querySelector('[data-binder-all]').disabled=skipped.size===0;
    form.querySelector('[data-binder-previous]').disabled=sheet===0;form.querySelector('[data-binder-next]').disabled=sheet===visibleSheets-1;
    resizePreview();
  }
  function toggleField(event){
    if(submitting)return;
    const field=event.target.closest('[data-binder-slot]');if(!field)return;
    const slot=Number(field.dataset.binderSlot);
    if(skipped.has(slot))skipped.delete(slot);else if(skipped.size<999&&slot<=1997)skipped.add(slot);else {form.querySelector('[data-binder-selection]').textContent='Maximal 999 Felder je Druckauftrag auslassen.';return;}
    update();
  }
  svg.addEventListener('click',toggleField);
  svg.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();toggleField(event);}});
  form.querySelector('[data-binder-all]').addEventListener('click',()=>{skipped.clear();sheet=0;update();});
  form.querySelector('[data-binder-navigation]').hidden=false;
  form.querySelector('[data-binder-field-actions]').hidden=false;
  form.querySelector('[data-binder-preview-tools]').hidden=false;
  form.querySelector('[data-binder-zoom-in]').addEventListener('click',()=>{zoom=Math.min(4,currentScale*1.25);resizePreview();});
  form.querySelector('[data-binder-zoom-out]').addEventListener('click',()=>{zoom=Math.max(0.25,currentScale/1.25);resizePreview();});
  form.querySelector('[data-binder-fit]').addEventListener('click',()=>{zoom='fit';stage.scrollTo(0,0);resizePreview();});
  form.addEventListener('input',update);
  form.querySelector('[data-binder-previous]').addEventListener('click',()=>{sheet--;update();});
  form.querySelector('[data-binder-next]').addEventListener('click',()=>{sheet++;update();});
  form.addEventListener('reset',()=>setTimeout(()=>{skipped.clear();sheet=0;zoom=null;stage.scrollTo(0,0);mode=form.elements.anzahlModus.value;manualCount=initialManualCount;update();},0));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(submitting||!form.reportValidity())return;
    const body=new URLSearchParams(new FormData(form));
    const projectKey=form.elements._projectRevision?.value.split(':')[0];
    const focused=document.activeElement;
    const controls=[...form.querySelectorAll('input,button')].map(control=>({control,disabled:control.disabled}));
    const result=form.querySelector('[data-binder-result]'),button=form.querySelector('button[type=submit]');
    submitting=true;form.setAttribute('aria-busy','true');
    controls.forEach(({control})=>{control.disabled=true;});
    button.textContent='PDF wird erzeugt…';result.hidden=false;result.textContent='PDF wird erzeugt…';result.classList.remove('binder-validation');
    try{
      const response=await fetch(form.action,{method:'POST',credentials:'same-origin',redirect:'error',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body});
      const payload=await response.json();
      if(!response.ok||payload.ok!==true)throw new Error(payload.error||'PDF konnte nicht erzeugt werden.');
      if(!projectKey||payload.projectDataRevision?.split(':')[0]!==projectKey)throw new Error('Projektkontext hat sich geändert. Bitte die Seite neu laden.');
      const pdf=new URL(payload.pdfUrl,location.origin);
      if(pdf.origin!==location.origin||pdf.pathname!=='/export/pdf-preview'||!pdf.searchParams.get('file'))throw new Error('Der PDF-Link konnte nicht bestätigt werden.');
      pdf.searchParams.set('v',String(Date.now()));pdf.hash='toolbar=1';
      const open=form.querySelector('[data-binder-open-pdf]');open.dataset.pdfSrc=pdf.pathname+pdf.search+pdf.hash;open.hidden=false;
      const meta=document.querySelector('meta[name="edoku-project-revision"]');if(meta)meta.content=payload.projectDataRevision;
      document.querySelectorAll('input[name="_projectRevision"]').forEach(input=>{input.value=payload.projectDataRevision;});
      controls.forEach(({control})=>{
        if(control.tagName!=='INPUT')return;
        if(['radio','checkbox'].includes(control.type))control.defaultChecked=control.checked;
        else control.defaultValue=control.value;
      });
      initialManualCount=countInput.value;
      result.textContent=payload.message||'PDF wurde erzeugt. Du kannst es jetzt öffnen.';
    }catch(error){
      result.classList.add('binder-validation');
      result.textContent=error.message==='Failed to fetch'?'Erstellung nicht bestätigt. Bitte vor erneutem Erzeugen die vorhandene Datei prüfen.':error.message||'Erstellung nicht bestätigt. Deine Auswahl bleibt erhalten.';
    }finally{
      controls.forEach(({control,disabled})=>{control.disabled=disabled;});
      submitting=false;form.removeAttribute('aria-busy');button.textContent='PDF erzeugen';update();
      if(form.contains(focused)&&!focused.disabled)focused.focus({preventScroll:true});
    }
  });
  if(form.dataset.logoUrl){logo.onload=()=>{logoReady=true;update();};logo.onerror=()=>{form.querySelector('[data-binder-logo-status]').hidden=false;};logo.src=form.dataset.logoUrl;}
  update();
  new ResizeObserver(resizePreview).observe(stage);
});
