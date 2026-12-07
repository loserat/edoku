const crypto = require('node:crypto');
const tenants = require('./tenantService');
const { connection } = require('./dbService');
const fields = { zusatz:200, strasse:200, hausnummer:40, postleitzahl:32, ort:200, land:100 };
const own = (value,key) => Object.prototype.hasOwnProperty.call(value,key);
const invalid = message => Object.assign(new Error(message),{status:400});
const revision = tenant => crypto.createHash('sha256').update(JSON.stringify([tenant.id,tenant.company])).digest('hex');
const format = address => [address.zusatz,[address.strasse,address.hausnummer].filter(Boolean).join(' '),[address.postleitzahl,address.ort].filter(Boolean).join(' '),address.land].filter(Boolean).join('\n');
function parseFields(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key=>!own(fields,key))) throw invalid('Bitte die Adressfelder neu laden.');
  return Object.fromEntries(Object.entries(fields).map(([key,max])=>{
    const text=value[key] ?? '';
    if(typeof text !== 'string' || text.length>max || /[\u0000-\u001f]/.test(text)) throw invalid('Bitte das Adressfeld '+key+' prüfen.');
    return [key,text.trim()];
  }));
}
function view(tenant) {
  const company=tenant.company, stored=company.adresse;
  const address=Object.fromEntries(Object.keys(fields).map(key=>[key,typeof stored?.[key]==='string'?stored[key]:'']));
  const structured=company.adressModus==='strukturiert' && format(address)===company.anschrift;
  return {revision:revision(tenant),mode:structured || (!company.anschrift && company.adressModus!=='frei') ? 'strukturiert' : 'frei',address,original:typeof company.anschrift==='string'?company.anschrift:''};
}
function save(actorId, body) {
  const db=connection();
  return db.transaction(()=>{
    const before=tenants.tenantForUser(actorId);
    if(!before?.canManageCompany)throw Object.assign(new Error('Du darfst die Firmendaten dieses Mandanten nicht ändern.'),{status:403});
    if(body._companyTenantId!==before.id)throw Object.assign(new Error('Die Firmenzuordnung wurde geändert. Bitte die Einstellungen neu laden.'),{status:409});
    if(typeof body._companyRevision!=='string' || !body._companyRevision)throw Object.assign(new Error('Der Firmenstand fehlt. Bitte die Einstellungen neu laden.'),{status:428});
    if(body._companyRevision!==revision(before))throw Object.assign(new Error('Die Firmendaten wurden inzwischen geändert. Deine Eingaben bleiben erhalten; bitte den aktuellen Stand neu laden und vergleichen.'),{status:409});
    if(!['frei','strukturiert'].includes(body.adressModus))throw invalid('Bitte die gewünschte Adresseingabe auswählen.');
    let address,canonical;
    if(body.adressModus==='strukturiert'){
      address=parseFields(body.adresse);canonical=format(address);
      if(!canonical && String(before.company.anschrift||'').trim())throw invalid('Die bisherige Anschrift bleibt erhalten. Bitte die Adresse in die Felder übertragen oder „Freie Anschrift“ beibehalten.');
    }else{
      canonical=body.anschrift;
      if(typeof canonical!=='string'||canonical.length>2000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(canonical))throw invalid('Bitte eine gültige Anschrift mit höchstens 2000 Zeichen eingeben.');
      // HTML textareas normalize line endings; a contact-only edit must retain the old bytes.
      const oldAddress=before.company.anschrift ?? '';
      if(canonical.replace(/\r\n?/g,'\n')===oldAddress.replace(/\r\n?/g,'\n'))canonical=oldAddress;
    }
    const contact={};
    for(const key of ['firma','telefon','email','webseite'])if(own(body,key)){
      if(typeof body[key]!=='string')throw invalid('Bitte die Firmendaten prüfen.');
      if(body[key]!==String(before.company[key]??''))contact[key]=body[key];
    }
    let current=Object.keys(contact).length?tenants.updateCompany(actorId,contact):before;
    const previousView=view(before),changedAddress=canonical!==(before.company.anschrift??'') || body.adressModus!==previousView.mode || address && JSON.stringify(address)!==JSON.stringify(previousView.address);
    if(changedAddress){
      const company={...current.company,anschrift:canonical,adressModus:body.adressModus};
      if(address)company.adresse={...(typeof current.company.adresse==='object'&&!Array.isArray(current.company.adresse)?current.company.adresse:{}),...address};
      db.prepare('UPDATE tenants SET company=?,updated_at=? WHERE id=?').run(JSON.stringify(company),new Date().toISOString(),before.id);
      current=tenants.tenantForUser(actorId);
    }
    return {revision:revision(current),anschrift:current.company.anschrift || '',changed:Object.keys(contact).length>0||Boolean(changedAddress)};
  })();
}
module.exports={fields,format,view,save,revision};
