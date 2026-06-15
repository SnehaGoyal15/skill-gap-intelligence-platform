import AuditLog from '../models/AuditLog.js'

export async function recordAuditEvent({
  req,
  userId = null,
  action,
  entityType,
  entityId = null,
  changes = null,
}) {
  try {
    await AuditLog.create({
      userId: userId ?? req?.user?._id ?? null,
      action,
      entityType,
      entityId,
      changes,
      ipAddress: req?.ip ?? '',
      userAgent: req?.headers?.['user-agent'] ?? '',
      timestamp: new Date(),
    })
  } catch (_error) {
    // Audit logging must never block the primary request flow.
  }
}
