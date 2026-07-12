import prisma from "../../prisma/index.js";

export class AuditService {
  static async log(data: {
    userId?: string;
    action: string;
    entity: string;
    entityId: string;
    description?: string;
    fromStatus?: string;
    toStatus?: string;
  }) {
    return prisma.auditLog.create({ data });
  }

  static async getAll(limit = 500) {
    return prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  }

  static async getByEntity(entity: string, entityId: string) {
    return prisma.auditLog.findMany({
      where: { entity, entityId },
      orderBy: { createdAt: "asc" },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  }
}
