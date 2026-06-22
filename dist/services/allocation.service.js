import prisma from "../../prisma/index.js";
export class AllocationService {
    static async getAll(activeOnly, scope) {
        const where = {};
        if (activeOnly === true)
            where.returnedDate = null;
        else if (activeOnly === false)
            where.returnedDate = { not: null };
        if (scope?.role === "STAFF") {
            where.userId = scope.userId;
        }
        return prisma.assetAllocation.findMany({
            where,
            include: {
                asset: { include: { category: true, department: true } },
                user: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
            orderBy: { assignedDate: "desc" },
        });
    }
}
