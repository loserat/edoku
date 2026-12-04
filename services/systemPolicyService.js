const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {z}=require('zod'),{assertSafePath}=require('./pathService'),{writeJson}=require('./jsonService');
const schema=z.object({version:z.literal(1).default(1),security:z.object({strongPasswords:z.boolean().default(false),minPasswordLength:z.number().int().min(15).max(64).default(15),sessionHours:z.union([z.literal(1),z.literal(8),z.literal(24),z.literal(168),z.literal(336)]).default(336)}).passthrough().default({strongPasswords:false,minPasswordLength:15,sessionHours:336}),updates:z.object({autoCheck:z.boolean().default(false),intervalHours:z.union([z.literal(6),z.literal(24),z.literal(168)]).default(24)}).passthrough().default({autoCheck:false,intervalHours:24})}).passthrough();
function createSystemPolicyService(root) {
 const file=path.join(root,'config/systemPolicy.json');let queue=Promise.resolve();
 async function snapshot(){
  await assertSafePath(root,file,{allowMissing:true,type:'file'});let raw;
  try {const stat=await fs.stat(file);if(stat.size>65536)throw Error('Configuration too large');raw=await fs.readFile(file,'utf8');}
  catch(error){if(error.code!=='ENOENT')throw Object.assign(new Error('Die Systemeinstellungen können nicht sicher gelesen werden. Der vorhandene Stand bleibt erhalten.'),{status:503});}
  let policy;try{policy=schema.parse(raw===undefined?{}:JSON.parse(raw));}catch{throw Object.assign(new Error('Die Systemeinstellungen sind ungültig. Bitte die Konfiguration wiederherstellen.'),{status:503});}
  return{policy,revision:crypto.createHash('sha256').update(raw===undefined?'missing':raw).digest('hex')};
 }
 function save(input,{expectedRevision}={}){
  const task=queue.catch(()=>{}).then(async()=>{
   const current=await snapshot();if(expectedRevision!==current.revision)throw Object.assign(new Error('Die Systemeinstellungen wurden inzwischen geändert. Bitte neu laden und erneut speichern.'),{status:409});
   const merged={...current.policy,...input,security:{...current.policy.security,...input.security},updates:{...current.policy.updates,...input.updates}};
   const result=schema.safeParse(merged);if(!result.success)throw Object.assign(new Error('Bitte gültige Passwort-, Anmelde- und Updatevorgaben auswählen.'),{status:400});
   await assertSafePath(root,file,{allowMissing:true,type:'file'});await writeJson(file,result.data);return snapshot();
  });queue=task;return task;
 }
 return{read:async()=>(await snapshot()).policy,snapshot,save};
}
module.exports={createSystemPolicyService};
