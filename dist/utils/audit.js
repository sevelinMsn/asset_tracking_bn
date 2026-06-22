import { AuditService } from "../services/audit.service.js";
export async function logAudit(req, action, entity, entityId, descriptionOrMeta, meta) {
    const resolved = typeof descriptionOrMeta === "string"
        ? { description: descriptionOrMeta, ...meta }
        : { ...descriptionOrMeta, ...meta };
    await AuditService.log({
        userId: req.user?.id,
        action,
        entity,
        entityId,
        description: resolved.description,
        fromStatus: resolved.fromStatus,
        toStatus: resolved.toStatus,
    });
}
