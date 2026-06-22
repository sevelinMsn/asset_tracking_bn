import prisma from "../../prisma/index.js";
export class AuditService {
    static async log(data) {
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
}
