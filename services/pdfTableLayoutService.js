// Bounded positional hints for the generic table reader; not a new text/API
// export. Preserve the existing raw extraction independently for legacy rules.
function tableLines(items,budget={cells:1200,chars:12000}){
 const rows=[];let truncated=false;
 for(const item of items){
  const text=String(item.str||'').trim();if(!text)continue;
  const x=item.transform?.[4],y=item.transform?.[5],width=item.width;
  if(![x,y,width].every(Number.isFinite)||width<0||Math.abs(x)>100000||Math.abs(y)>100000)continue;
  if(text.length>300||budget.cells<=0||budget.chars<text.length){truncated=true;break;}
  budget.cells--;budget.chars-=text.length;
  let row=rows.find(r=>Math.abs(r.y-y)<=1.5);
  if(!row){if(rows.length>=100){truncated=true;break;}row={y,cells:[]};rows.push(row);}
  row.cells.push({text,x,width});
 }
 const lines=rows.sort((a,b)=>b.y-a.y).map(row=>{
  const cells=[];
  for(const cell of row.cells.sort((a,b)=>a.x-b.x)){
   const last=cells.at(-1),gap=last?cell.x-last.x-last.width:Infinity;
   if(last&&gap>=-1&&gap<=8){last.text+=' '+cell.text;last.width=cell.x+cell.width-last.x;if(last.text.length>300)truncated=true;}
   else cells.push({...cell});
  }
  if(cells.length>(budget.rowCells||20))truncated=true;
  return {cells:cells.slice(0,budget.rowCells||20).map(({text,x})=>({text,x:Math.round(x*100)/100}))};
 });
 return {truncated,lines};
}
module.exports={tableLines};
