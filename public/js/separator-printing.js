document.addEventListener('DOMContentLoaded',()=>{
  const form=document.querySelector('[data-separator-printing]');if(!form)return;
  const entries=JSON.parse(form.dataset.entries),project=JSON.parse(form.dataset.project),svg=form.querySelector('[data-separator-paper]'),content=form.querySelector('[data-separator-content]');
  const measure=document.createElement('canvas').getContext('2d');let page=0,logoReady=false,logoFailed=false;
  const create=(name,attrs,text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',name);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,String(v)));if(text!==undefined)node.textContent=text;return node;};
  const checked=name=>form.elements[name].checked;
  function update(){
    const selectedIds=[...form.querySelectorAll('[name=entryIds]:checked')].map(x=>x.value),valid=selectedIds.length>0;
    const options={format:form.elements.format.value,showInnenText:checked('showInnenText'),showRegisterTitel:checked('showRegisterTitel'),showProjektinfo:checked('showProjektinfo'),showLogo:checked('showLogo'),showGuides:checked('showGuides'),showCutMarks:checked('showCutMarks')};
    const plan=SeparatorLayout.createPlan(entries,{...options,...(valid?{selectedIds}:{})}),layout=SeparatorLayout.createLayout(options);
    if(!valid){plan.items=[];plan.pages=0;}page=Math.max(0,Math.min(page,plan.pages-1));
    svg.setAttribute('viewBox',`0 0 ${plan.width} ${plan.height}`);form.style.setProperty('--separator-ratio',`${plan.width} / ${plan.height}`);content.replaceChildren();
    content.append(create('rect',{x:0,y:0,width:plan.width,height:plan.height,fill:'white','data-separator-sheet':''}));
    const text=(group,region,value,bold=true)=>{
      measure.font=`${bold?'bold ':''}${region.size}px Arial`;const lines=[];let line='';
      for(const char of String(value)){if(line&&measure.measureText(line+char).width>region.width){lines.push(line);line='';}line+=char;}if(line)lines.push(line);
      const max=Math.max(1,Math.floor(region.height/(region.size*1.25))),visible=lines.slice(0,max);if(lines.length>max)visible[max-1]=visible[max-1].slice(0,-1)+'…';
      const start=region.y+(region.height-visible.length*region.size*1.25)/2+region.size;
      const node=create('text',{'font-family':'Arial, sans-serif','font-size':region.size,'font-weight':bold?600:400,fill:'#111827','text-anchor':'middle'});
      visible.forEach((value,i)=>node.append(create('tspan',{x:region.x+region.width/2,y:start+i*region.size*1.25},value)));group.append(node);
    };
    const visible=plan.items.filter(item=>item.page===page);
    visible.forEach(item=>{
      const group=create('g',{transform:`translate(${item.x} ${item.y})`,'data-separator-entry':item.entry.id});content.append(group);
      if(options.showGuides){group.append(create('rect',{...layout.outline,fill:'none',stroke:'#cbd5e1','stroke-width':0.8}));group.append(create('line',{x1:layout.foldX,y1:layout.margin,x2:layout.foldX,y2:layout.height-layout.margin,stroke:'#cbd5e1','stroke-dasharray':'4 4'}));}
      text(group,layout.chapter,item.entry.chapter);
      if(options.showInnenText)text(group,layout.title,item.entry.title);
      if(options.showLogo&&logoReady)group.append(create('image',{...layout.logo,href:form.dataset.logoUrl,preserveAspectRatio:'xMidYMid meet'}));
      if(options.showProjektinfo)text(group,layout.project,[project.name,project.number].filter(Boolean).join(' | '),false);
      const register=create('g',{transform:`translate(${layout.registerOrigin.x} ${layout.registerOrigin.y}) rotate(${layout.registerOrigin.angle})`});group.append(register);
      text(register,layout.register,options.showRegisterTitel?[item.entry.chapter,item.entry.title].filter(Boolean).join('  '):item.entry.chapter);
    });
    if(options.format==='a4'&&options.showCutMarks)plan.cutLines.forEach(l=>content.append(create('line',{...l,stroke:'#94a3b8','stroke-width':0.5,'stroke-dasharray':'3 4','data-separator-cut':''})));
    form.querySelector('[data-separator-cut-option]').hidden=options.format!=='a4';
    form.querySelector('[data-separator-format]').textContent=options.format==='a4'?'A4 · Querformat':'240 × 105 mm';
    form.querySelector('[data-separator-summary]').textContent=`${selectedIds.length} Trennstreifen · ${plan.pages} ${plan.pages===1?'Druckseite':'Druckseiten'}`;
    form.querySelector('[data-separator-selection]').textContent=`${selectedIds.length} / ${entries.length}`;
    form.querySelector('[data-separator-page]').textContent=plan.pages?`Seite ${page+1} von ${plan.pages}`:'Keine Auswahl';
    form.querySelector('[data-separator-current]').textContent=visible.map(item=>`${item.entry.chapter} · ${item.entry.title}`).join(' / ');
    form.querySelector('[data-separator-validation]').hidden=valid;form.querySelector('button[type=submit]').disabled=!valid;
    form.querySelector('[data-separator-previous]').disabled=page===0;form.querySelector('[data-separator-next]').disabled=page>=plan.pages-1;
    form.querySelector('[data-separator-logo-warning]').hidden=!options.showLogo||(!logoFailed&&!!form.dataset.logoUrl);
  }
  form.querySelector('[data-separator-navigation]').hidden=false;
  form.addEventListener('input',update);
  form.querySelector('[data-separator-previous]').addEventListener('click',()=>{page--;update();});
  form.querySelector('[data-separator-next]').addEventListener('click',()=>{page++;update();});
  for(const [name,value]of [['all',true],['none',false]])form.querySelector(`[data-separator-${name}]`).addEventListener('click',()=>{form.querySelectorAll('[name=entryIds]').forEach(x=>x.checked=value);page=0;update();});
  form.addEventListener('reset',()=>setTimeout(()=>{page=0;update();},0));
  if(form.dataset.logoUrl){const logo=new Image();logo.onload=()=>{logoReady=true;update();};logo.onerror=()=>{logoFailed=true;update();};logo.src=form.dataset.logoUrl;}
  update();
});
