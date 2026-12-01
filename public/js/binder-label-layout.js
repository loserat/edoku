// Eigenständiger Layoutkern: keine DOM-, Datei-, PDF- oder edoku-Abhängigkeiten.
(function (root, factory) {
  const api=factory();
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.BinderLabelLayout=api;
})(globalThis, function () {
  'use strict';
// Gemeinsame Inhaltsflächen für Vorschau und tatsächlichen Druck.
function createLayout(width, height, crosswise = false, withLogo = false, cutout = null) {
  if (![width,height].every(value=>Number.isFinite(value)&&value>0)) throw new TypeError("Etikettenmaße müssen positive Zahlen sein.");
  const vertical=height>width,length=vertical?height:width,breadth=vertical?width:height;
  const w=crosswise?breadth:length,h=crosswise?length:breadth,pad=12,large=w>150;
  const angle=(crosswise?90:180)-(vertical?90:0);
  if(cutout){
    if(!vertical||![cutout.x,cutout.y,cutout.radius,cutout.safeMargin].every(Number.isFinite)||cutout.radius<=0||cutout.safeMargin<0||cutout.x-cutout.radius<0||cutout.x+cutout.radius>width||cutout.y+cutout.radius>height)throw new TypeError('Ungültige Griffloch-Geometrie.');
    // Der gesamte Inhalt endet oberhalb des Grifflochs, einschließlich Sicherheitsabstand.
    const usableHeight=cutout.y-cutout.radius-cutout.safeMargin;
    if(usableHeight<=width)throw new RangeError('Zu wenig Beschriftungsfläche vor dem Griffloch.');
    const inner=createLayout(width,usableHeight,crosswise,withLogo);
    const origin={x:width/2,y:usableHeight/2};
    return {...inner,width:w,height:h,angle,origin,previewOrigin:crosswise?origin:{x:origin.y,y:width-origin.x}};
  }
  if(crosswise) {
    // Lange Vollhöhen-Etiketten erhalten proportionale Abschnitte mit Druckrand.
    const inset=h>600?18:8,scale=h>600?(h-2*inset)/(192*2.83464567-16):1;
    const table={x:-w/2+6,y:-h/2+inset,width:w-12,height:h-2*inset},innerX=table.x+6,innerWidth=table.width-12;
    return {width:w,height:h,angle,table,tableLines:[table.y+88*scale,table.y+194*scale,table.y+412*scale],
      logo:withLogo?{x:innerX,y:table.y+19*scale,width:innerWidth,height:50*scale}:null,
      heading:{x:innerX,y:table.y+98*scale,width:innerWidth,height:12,size:6.5},
      title:{x:innerX,y:table.y+120*scale,width:innerWidth,height:66*scale,size:large?16:12},
      details:{x:innerX,y:table.y+194*scale,width:innerWidth,height:218*scale,size:large?10:8.5},
      number:{x:innerX,y:table.y+454*scale,width:innerWidth,height:32*scale,size:large?14:11},
      format:{x:innerX,y:table.y+table.height-20,width:innerWidth,height:12,size:5.5}};
  }
  const x=-w/2+pad,available=w-2*pad,tall=h>150;
  return {width:w,height:h,angle,logo:withLogo?{x:-40,y:-h/2+(tall?12:6),width:80,height:tall?32:18}:null,
    heading:{x,y:-h/2+(withLogo?(tall?51:28):12),width:available,height:tall?10:8,size:tall?6.5:5.5},
    title:{x,y:-h/2+(withLogo?(tall?74:44):30),width:available,height:withLogo?(tall?44:16):(tall?45:24),size:withLogo?(tall?16:11):(tall?18:14)},
    details:{x,y:-h/2+(withLogo?(tall?125:66):(tall?86:60)),width:available,height:withLogo?(tall?14:10):(tall?35:18),size:tall?9:6.5},
    number:{x,y:h/2-25,width:available,height:tall?14:11,size:tall?8:7},
    format:{x,y:h/2-11,width:available,height:8,size:5.5}};
}

function tableRows(layout, fields = []) {
  if (!Array.isArray(fields) || fields.length>4) throw new RangeError("Bis zu vier Informationszeilen sind unterstützt.");
  if (!layout.table || !fields.length) return [];
  return fields.map((field,i)=>{
    const rowHeight=layout.details.height/fields.length,rowY=layout.details.y+i*rowHeight,valueHeight=Math.min(42,rowHeight-26),labelY=rowY+(rowHeight-valueHeight-18)/2;
    return {...field,separator:i?rowY:null,
      labelRegion:{...layout.details,y:labelY,height:10,size:layout.width>150?6:5.5},
      valueRegion:{...layout.details,y:labelY+18,height:valueHeight}};
  });
}
// Reine Ansichtsgeometrie: Originalpositionen und Drucklayout bleiben unverändert.
function previewLayout(profile, crosswise=false, fieldIndex=null) {
  if(fieldIndex!==null&&(!Number.isInteger(fieldIndex)||!profile.positions[fieldIndex]))throw new RangeError('Ungültiges Vorschaufeld.');
  const vertical=profile.positions[0].height>profile.positions[0].width,rotate=crosswise!==vertical;
  if(fieldIndex!==null){
    const p=profile.positions[fieldIndex],width=rotate?p.height:p.width,height=rotate?p.width:p.height;
    return {width:width+24,height:height+24,positions:[{x:12,y:12,width,height,row:fieldIndex}]};
  }
  return {width:rotate?profile.pageHeight:profile.pageWidth,height:rotate?profile.pageWidth:profile.pageHeight,
    positions:profile.positions.map((p,row)=>{const field=rotate?{x:p.y,y:profile.pageWidth-p.x-p.width,width:p.height,height:p.width,row}:{...p,row};if(profile.cutout)field.cutout={x:rotate?profile.cutout.y:profile.cutout.x,y:rotate?p.width-profile.cutout.x:profile.cutout.y,radius:profile.cutout.radius};return field;})};
}
return {createLayout,tableRows,previewLayout};
});
