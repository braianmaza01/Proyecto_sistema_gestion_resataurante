const AuditLog = require('../models/AuditLog');

async function logAction({ userId = null, action, entity = '', entityId = null, detail = '' }) {
  if (!action) throw new Error('action es obligatorio');

  const log = new AuditLog({
    userId,
    action: String(action).trim(),
    entity: String(entity).trim(),
    entityId,
    detail: String(detail).trim(),
    createdAt: new Date()
  });

  await log.save();
  return log;
}

async function getLogs(limit = 100) {
  return AuditLog.find().sort({ createdAt: -1 }).limit(Number(limit) || 100);
}

async function getLogsByEntity(entity) {
  return AuditLog.find({ entity }).sort({ createdAt: -1 });
}

module.exports = {
  logAction,
  getLogs,
  getLogsByEntity
};