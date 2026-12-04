const {mergeFormTemplates}=require('./formTemplateService');
const {revisionFor}=require('./areaSettingsService');
function areaEditorView({areas,rawTemplates,projectName,hasProject}){
 const templates=mergeFormTemplates(rawTemplates),options=areas.optionen || [];
 function effective(template,name){const form=template.leistungsbereichFormulare?.[name],legacy=template.leistungsbereichTexte?.[name];if(form?.text)return form.text;if(legacy)return legacy;const variant=Object.values(template.textVarianten||{}).find(value=>(value.match||[]).includes(name));return variant?.text || template.textVarianten?.default?.text || template.bodyText || '';}
 return {revision:revisionFor(areas,rawTemplates),projectName:projectName||'Kein Projekt geöffnet',hasProject,templates:Object.entries(templates).map(([key,value])=>({key,label:value.name,defaultText:effective(value,'')})),areas:options.map(name=>({name,active:(areas.aktiv||[]).includes(name),forms:Object.entries(templates).map(([key,value])=>({key,label:value.name,enabled:value.leistungsbereichFormulare?.[name]?.erzeugen!==false,text:effective(value,name),custom:Boolean(value.leistungsbereichFormulare?.[name]?.text || value.leistungsbereichTexte?.[name])}))}))};
}
module.exports={areaEditorView};
