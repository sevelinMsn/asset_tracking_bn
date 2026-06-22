import prisma from "../../prisma/index.js";
const reporterSelect = {
    select: { id: true, firstName: true, lastName: true, email: true },
};
export class DashboardService {
    static async getAdminStats() {
        const [totalAssets, availableAssets, assignedAssets, maintenanceAssets, retiredAssets, totalUsers, activeAllocations, pendingMaintenance, assetsByCategory, recentMovements,] = await Promise.all([
            prisma.asset.count(),
            prisma.asset.count({ where: { status: "AVAILABLE" } }),
            prisma.asset.count({ where: { status: "ASSIGNED" } }),
            prisma.asset.count({ where: { status: "MAINTENANCE" } }),
            prisma.asset.count({ where: { status: "RETIRED" } }),
            prisma.user.count(),
            prisma.assetAllocation.count({ where: { returnedDate: null } }),
            prisma.maintenanceRecord.count({
                where: { status: { in: ["PENDING", "IN_PROGRESS"] } },
            }),
            prisma.assetCategory.findMany({
                include: { _count: { select: { assets: true } } },
            }),
            prisma.assetMovement.findMany({
                take: 5,
                orderBy: { movementDate: "desc" },
                include: {
                    movedBy: { select: { id: true, firstName: true, lastName: true } },
                },
            }),
        ]);
        return {
            role: "ADMIN",
            summary: {
                totalAssets,
                availableAssets,
                assignedAssets,
                maintenanceAssets,
                retiredAssets,
                totalUsers,
                activeAllocations,
                pendingMaintenance,
            },
            assetsByCategory: assetsByCategory.map((c) => ({
                category: c.name,
                count: c._count.assets,
            })),
            recentMovements,
        };
    }
    static async getStaffStats(userId) {
        const activeAllocationFilter = {
            userId,
            returnedDate: null,
        };
        const [myAssets, myMaintenance, myPendingMaintenance, myReportedCount] = await Promise.all([
            prisma.asset.findMany({
                where: { allocations: { some: activeAllocationFilter } },
                include: {
                    category: true,
                    department: true,
                    allocations: {
                        where: activeAllocationFilter,
                        include: {
                            user: {
                                select: { id: true, firstName: true, lastName: true, email: true },
                            },
                        },
                    },
                },
                orderBy: { name: "asc" },
            }),
            prisma.maintenanceRecord.findMany({
                where: {
                    OR: [
                        { reportedById: userId },
                        { asset: { allocations: { some: activeAllocationFilter } } },
                    ],
                },
                include: {
                    asset: { select: { id: true, assetTag: true, name: true, status: true } },
                    reportedBy: reporterSelect,
                },
                orderBy: { reportedDate: "desc" },
                take: 10,
            }),
            prisma.maintenanceRecord.count({
                where: {
                    reportedById: userId,
                    status: { in: ["PENDING", "IN_PROGRESS"] },
                },
            }),
            prisma.maintenanceRecord.count({ where: { reportedById: userId } }),
        ]);
        return {
            role: "STAFF",
            summary: {
                myAssignedAssets: myAssets.length,
                myPendingMaintenance,
                myReportedIssues: myReportedCount,
            },
            myAssets,
            myMaintenance,
        };
    }
}
