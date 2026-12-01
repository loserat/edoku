// Wiederverwendbare Druckgeometrie, ohne DOM-, Datei- oder edoku-Abhängigkeiten.
(function (root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SeparatorLayout=api;
})(globalThis,function(){
  'use strict';
  const mm=value=>value*72/25.4;
  const width=mm(240),height=mm(105);
  function normalizeOptions(input={}) {
    const format=input.format??'native';
    if(!['native','a4'].includes(format))throw new RangeError('Ungültiges Trennstreifenformat.');
    return {format,showInnenText:input.showInnenText===true,showRegisterTitel:input.showRegisterTitel===true,
      showProjektinfo:input.showProjektinfo===true,showLogo:input.showLogo===true,
      showGuides:input.showGuides!==false,showCutMarks:input.showCutMarks!==false};
  }
  function createLayout(input={}) {
    const options=normalizeOptions(input),margin=18,registerWidth=86,bodyX=margin+54,bodyWidth=width-registerWidth-bodyX-margin;
    return {width,height,outline:{x:margin,y:margin,width:width-2*margin,height:height-2*margin},
      foldX:width-margin-registerWidth,margin,
      chapter:{x:bodyX,y:margin+34,width:bodyWidth,height:42,size:options.showInnenText?22:30},
      title:{x:bodyX,y:margin+81,width:bodyWidth,height:70,size:15},
      logo:{x:bodyX+bodyWidth/2-55,y:height-94,width:110,height:34},
      project:{x:bodyX,y:height-48,width:bodyWidth,height:25,size:9},
      register:{x:-(height-margin*3)/2,y:-(registerWidth-24)/2,width:height-margin*3,height:registerWidth-24,size:options.showRegisterTitel?10:17},
      registerOrigin:{x:width-margin-registerWidth/2,y:height/2,angle:-90}};
  }
  function createPlan(entries,input={}) {
    const options=normalizeOptions(input);let chosen=entries;
    if(input.selectedIds!==undefined){
      const ids=input.selectedIds;
      if(!Array.isArray(ids)||ids.length===0||ids.length>1000||ids.some(id=>typeof id!=='string'||id.length>200))throw new RangeError('Bitte mindestens ein gültiges Kapitel auswählen.');
      const available=new Set(entries.map(entry=>entry.id));
      if(ids.some(id=>!available.has(id)))throw new RangeError('Die Kapitelauswahl ist veraltet. Bitte die Exportansicht neu öffnen.');
      const selected=new Set(ids);chosen=entries.filter(entry=>selected.has(entry.id));
    }
    const perPage=options.format==='a4'?2:1,paperWidth=options.format==='a4'?mm(297):width,paperHeight=options.format==='a4'?mm(210):height;
    return {options,width:paperWidth,height:paperHeight,perPage,pages:Math.ceil(chosen.length/perPage),
      items:chosen.map((entry,i)=>({entry,page:Math.floor(i/perPage),x:(paperWidth-width)/2,y:i%perPage*height})),
      cutLines:options.format==='a4'?[{x1:(paperWidth-width)/2,y1:8,x2:(paperWidth-width)/2,y2:paperHeight-8},{x1:(paperWidth+width)/2,y1:8,x2:(paperWidth+width)/2,y2:paperHeight-8},{x1:8,y1:height,x2:paperWidth-8,y2:height}]:[]};
  }
  return {normalizeOptions,createLayout,createPlan};
});
