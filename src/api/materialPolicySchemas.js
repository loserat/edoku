const {z}=require('./schemas');
const {keys,legacyKeys}=require('../../services/documentationMaterialPolicy');
const exclusions=z.object(Object.fromEntries(keys.map(key=>[key,legacyKeys.includes(key)?z.boolean():z.boolean().optional()]))).strict();
module.exports={exclusions};
