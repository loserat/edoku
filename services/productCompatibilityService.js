// Bounded OBO Rapid-80 evidence chain. A mention, equal width alone or a user
// selection is never sufficient. Both PDFs must first pass article binding.
function oboCoverCompatibility(text,target,proof){
 if(!proof||proof.state!=='matched'||proof.truncated||!proof.sourceLinked)return false;
 if(!/^OBO(?: Bettermann)?$/i.test(target.manufacturer)||target.model!=='GK-OTGRW')return false;
 const required=String(target.variant||'').match(/^passend für (GK-\d{5}(?:RW|CW|LGR))$/i);
 if(!required||required[1]!==proof.model)return false;
 if(!/Kanaloberteil\s+glatt,\s*zum\s+Verschließen\s+von\s+Geräteeinbaukanälen\s+mit\s+80er-Systemöffnung\./i.test(text))return false;
 if(!/Geräteeinbaukanal\s+Rapid\s+80\b/i.test(proof.text))return false;
 const opening=[...proof.text.matchAll(/Die\s+Systemöffnung\s+beträgt\s+(\d+(?:[.,]\d+)?)\s*mm/gi)];
 const width=[...text.matchAll(/(?:^|\n)Breite\s*:?\s*(\d+(?:[.,]\d+)?)\s*mm\b/gi)];
 // The existing article-bound dimension reader normalizes OBO's vertical
 // table to an explicitly labeled L/B/H line; only its middle axis is width.
 for(const m of text.matchAll(/(?:^|\n)Länge\s*×\s*Breite\s*×\s*Höhe\s+(\d+(?:[.,]\d+)?)\s*×\s*(\d+(?:[.,]\d+)?)\s*×\s*(\d+(?:[.,]\d+)?)\s*mm\b/gi))width.push([m[0],m[2]]);
 const n=s=>Number(s.replace(',','.'));
 // Published 80-series naming and physical 76.5-mm opening are different
 // concepts. Require the exact explicit dimensions from these own articles.
 return opening.length>0&&width.length>0&&opening.every(m=>n(m[1])===76.5)&&width.every(m=>n(m[1])===76.5);
}
function explicitCompatibility(text,target,proof){
 const name=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const expected=String(target.variant||'').match(/^(?:passend für|compatible with)\s+([^\n;·]{1,100})$/i);
 if(!expected)return false;
 const parent=name(expected[1]),ownCodes=[target.model,target.documentModel].filter(Boolean).map(name);
 const values=(body,label)=>[...String(body).matchAll(new RegExp('(?:^|\\n)\\s*(?:'+label+')\\s*:\\s*([^\\n]{1,100})','gi'))].map(m=>name(m[1]));
 const denied=values(text,'not compatible with|nicht kompatibel mit|incompatibility');if(denied.includes(parent))return false;
 if(values(text,'compatible with|passend für|compatibility|kompatibilität').includes(parent))return true;
 if(!proof||proof.state!=='matched'||proof.truncated||!proof.sourceLinked||name(proof.model)!==parent)return false;
 if(values(proof.text,'incompatible accessory|nicht geeignetes zubehör|incompatibleAccessory').some(value=>ownCodes.includes(value)))return false;
 return values(proof.text,'compatible accessory|passendes zubehör|accessory').some(value=>ownCodes.includes(value));
}
module.exports={oboCoverCompatibility,explicitCompatibility};
