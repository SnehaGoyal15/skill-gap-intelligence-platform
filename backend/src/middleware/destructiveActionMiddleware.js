import { recordAuditEvent } from '../utils/auditLogger.js'

export function logDestructiveAction({ action, entityType }) {
  return (req, res, next) => {
    const originalJson = res.json.bind(res)
    const originalSend = res.send.bind(res)
    let logged = false

    const finalize = async () => {
      if (logged || res.statusCode >= 400) {
        return
      }

      logged = true

      await recordAuditEvent({
        req,
        action,
        entityType,
        entityId: req.auditEntityId ?? req.params?.id ?? req.params?.userId ?? null,
        changes: req.auditChanges ?? null,
      })
    }

    res.json = function patchedJson(body) {
      void finalize()
      return originalJson(body)
    }

    res.send = function patchedSend(body) {
      void finalize()
      return originalSend(body)
    }

    res.on('close', () => {
      void finalize()
    })

    next()
  }
}

