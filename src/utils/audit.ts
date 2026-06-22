import { Request } from "express";
import { AuditService } from "../services/audit.service.js";

type AuditMeta = {
  description?: string;
  fromStatus?: string;
  toStatus?: string;
};

export async function logAudit(
  req: Request,
  action: string,
  entity: string,
  entityId: string,
  descriptionOrMeta?: string | AuditMeta,
  meta?: AuditMeta
) {
  const resolved: AuditMeta =
    typeof descriptionOrMeta === "string"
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
