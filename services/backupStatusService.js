const fs = require('node:fs/promises');
const path = require('node:path');
const { z } = require('zod');
const stamp = z.string().datetime({ offset:true });
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const receipt = z.object({ format:z.literal('edoku-backup-status-v1'), version:z.string().regex(/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/),
  backupCreatedAt:stamp, checkedAt:stamp, restoreCheckedAt:stamp, manifestSha256:z.string().regex(/^[a-f0-9]{64}$/),
  fileCount:count, bytes:count, databaseTables:count, imageIncluded:z.literal(true), restoreVerified:z.literal(true) }).strict();
async function backupStatus(root, { statusFile = path.join(root,'config/installationBackupStatus.json'), now = Date.now() } = {}) {
  let status = { available:false, message:'Kein geprüfter Betriebsnachweis bereitgestellt.' };
  try {
    const info = await fs.lstat(statusFile);
    if (!info.isFile() || info.isSymbolicLink() || info.size > 16384) throw Error('Invalid receipt');
    const record = receipt.parse(JSON.parse(await fs.readFile(statusFile,'utf8')));
    if ([record.backupCreatedAt,record.checkedAt,record.restoreCheckedAt].some(value=>Date.parse(value)>now+60000) || Date.parse(record.checkedAt)<Date.parse(record.backupCreatedAt) || Date.parse(record.restoreCheckedAt)<Date.parse(record.backupCreatedAt)) throw Error('Invalid chronology');
    status = { available:true, record, ageDays:Math.max(0,Math.floor((now-Date.parse(record.backupCreatedAt))/86400000)), message:'Sicherung und getrennte Wiederherstellungsprobe nachgewiesen.' };
  } catch(error) { if(error.code!=='ENOENT') status.message='Der Betriebsnachweis ist ungültig oder nicht lesbar. Sicherungsstatus offen.'; }
  let freeBytes = null;
  try { const space=await fs.statfs(root); freeBytes=space.bavail*space.bsize; } catch { /* Optional host capability. */ }
  return { ...status, freeBytes };
}
module.exports = { backupStatus, receipt };
