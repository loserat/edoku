const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {fixture}=require('./helpers/integrationFixture');
const profiles=require('../services/creatorProfileService');
const tenant=require('../services/tenantService');
const dbs=require('../services/dbService');

test('Firmenprofil gemeinsam, Ersteller und Unterschrift persönlich; fremder Mandant bleibt getrennt',async()=>{
  const f=await fixture();
  try {
    const aliceTenant=tenant.tenantForUser('alice');
    const seeded=f.db.prepare("SELECT * FROM users WHERE id='alice'").get();
    dbs.createUser({id:'colleague',email:'colleague',name:'Kollegin',role:'user',status:'active',passwordHash:seeded.password_hash,passwordSalt:seeded.password_salt,currentProjectId:null,createdAt:seeded.created_at,updatedAt:seeded.updated_at,tenantId:aliceTenant.id});
    const globalFile=path.join(f.root,'config/systemEinstellungen.json'),original=await fs.readFile(globalFile);
    tenant.updateCompany('alice',{firma:'Testfirma Gemeinsam',anschrift:'Fiktive Straße 1',telefon:'123',email:'firma@example.invalid'});
    await profiles.saveCreatorFields(f.root,'alice',{name:'Ersteller Alpha',bearbeiter:'Technik',email:'alpha@example.invalid',firma:'NICHT-ÜBERNEHMEN',logoPfad:'creator/fremd.png'});
    await profiles.saveCreatorFields(f.root,'colleague',{name:'Ersteller Beta',bearbeiter:'Prüfung',email:'beta@example.invalid'});
    const a=await profiles.userCreatorSettings(f.root,'alice'),b=await profiles.userCreatorSettings(f.root,'colleague'),foreign=await profiles.userCreatorSettings(f.root,'bob');
    assert.equal(a.ersteller.firma,'Testfirma Gemeinsam');assert.equal(b.ersteller.firma,'Testfirma Gemeinsam');assert.equal(a.ersteller.name,'Ersteller Alpha');assert.equal(b.ersteller.name,'Ersteller Beta');assert.equal(foreign.ersteller.firma,'');
    assert.equal(a.personalSignature.enabled,false);assert.equal(a.personalSignature.path,'');assert.equal(a.ersteller.logoPfad,'');assert.deepEqual(await fs.readFile(globalFile),original);
    assert.throws(()=>tenant.updateCompany('colleague',{firma:'Unberechtigt'}),{status:403});
    await Promise.all([profiles.saveCreatorFields(f.root,'alice',{name:'Neue Person'}),profiles.updateCreator(f.root,'alice',p=>({...p,signaturePfad:'creator/signatures/synthetic.png'}))]);
    const after=await profiles.userCreatorSettings(f.root,'alice');assert.equal(after.personalProfile.name,'Neue Person');assert.equal(after.personalSignature.path,'creator/signatures/synthetic.png');assert.equal((await profiles.userCreatorSettings(f.root,'colleague')).personalSignature.path,'');
    assert.equal(after.personalSignature.enabled,false);
    const file=profiles.profileFile(f.root,'alice');const value=JSON.parse(await fs.readFile(file));value.userId='bob';await fs.writeFile(file,JSON.stringify(value));
    await assert.rejects(profiles.userCreatorSettings(f.root,'alice'),/Benutzerkonto/);
  }finally{await f.cleanup();}
});

test('Unterschriftsupload akzeptiert echte eigene Rasterbilder und überschreibt weder Logo noch andere Signatur',async()=>{
  const f=await fixture();
  try {
    const {savePersonalSignature}=require('../services/logoService');
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
    const body=data=>Buffer.concat([Buffer.from('--synthetic\r\nContent-Disposition: form-data; name="signature"; filename="signature.png"\r\nContent-Type: image/png\r\n\r\n'),data,Buffer.from('\r\n--synthetic--\r\n')]);
    const alpha=await savePersonalSignature(path.join(f.root,'storage'),'alice',body(png),'multipart/form-data; boundary=synthetic');
    const beta=await savePersonalSignature(path.join(f.root,'storage'),'bob',body(png),'multipart/form-data; boundary=synthetic');
    assert.notEqual(alpha,beta);assert.ok(alpha.includes(profiles.profileKey('alice')));assert.deepEqual(await fs.readFile(path.join(f.root,'storage',alpha)),png);
    await assert.rejects(savePersonalSignature(path.join(f.root,'storage'),'alice',body(Buffer.from('not an image')),'multipart/form-data; boundary=synthetic'));
    const folder=path.dirname(profiles.profileFile(f.root,'alice'));await fs.mkdir(path.dirname(folder),{recursive:true});await fs.symlink(path.join(f.root,'config'),folder,'dir');
    await assert.rejects(profiles.saveCreatorFields(f.root,'alice',{name:'Blocked'}),{status:403});
  }finally{await f.cleanup();}
});
