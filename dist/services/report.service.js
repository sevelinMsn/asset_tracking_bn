import { HttpError } from "../utils/HttpError.js";
import prisma from "../../prisma/index.js";
const reporterSelect = {
    select: { id: true, firstName: true, lastName: true, email: true },
};
const userSelect = {
    select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        department: true,
    },
};
const assetBriefSelect = {
    select: { id: true, assetTag: true, name: true, status: true, category: true, department: true },
};
export class ReportService {
    static async inventory(filters = {}, scope) {
        const where = {};
        if (filters.status)
            where.status = filters.status;
        if (filters.categoryId)
            where.categoryId = filters.categoryId;
        if (filters.departmentId)
            where.departmentId = filters.departmentId;
        if (filters.search) {
            where.OR = [
                { name: { contains: filters.search, mode: "insensitive" } },
                { assetTag: { contains: filters.search, mode: "insensitive" } },
                { serialNumber: { contains: filters.search, mode: "insensitive" } },
            ];
        }
        if (scope?.role === "STAFF") {
            where.allocations = {
                some: { userId: scope.userId, returnedDate: null },
            };
        }
        return prisma.asset.findMany({
            where,
            include: { category: true, department: true },
            orderBy: { assetTag: "asc" },
        });
    }
    static async allocations(activeOnly = true, scope, userId) {
        const where = activeOnly ? { returnedDate: null } : {};
        if (scope?.role === "STAFF") {
            where.userId = scope.userId;
        }
        else if (userId) {
            where.userId = userId;
        }
        return prisma.assetAllocation.findMany({
            where,
            include: {
                asset: { include: { category: true, department: true } },
                user: userSelect,
            },
            orderBy: { assignedDate: "desc" },
        });
    }
    static async maintenance(status, scope, filters) {
        const where = {};
        if (status) {
            where.status = status;
        }
        if (filters?.assetId) {
            where.assetId = filters.assetId;
        }
        if (filters?.userId) {
            where.reportedById = filters.userId;
        }
        if (scope?.role === "STAFF") {
            where.OR = [
                { reportedById: scope.userId },
                {
                    asset: {
                        allocations: {
                            some: { userId: scope.userId, returnedDate: null },
                        },
                    },
                },
            ];
        }
        return prisma.maintenanceRecord.findMany({
            where,
            include: {
                asset: { select: { id: true, assetTag: true, name: true, status: true } },
                reportedBy: reporterSelect,
            },
            orderBy: { reportedDate: "desc" },
        });
    }
    static async movements(filters = {}, scope) {
        const where = {};
        if (filters.assetId) {
            where.assetId = filters.assetId;
        }
        if (filters.userId) {
            where.movedById = filters.userId;
        }
        if (scope?.role === "STAFF") {
            where.OR = [
                { movedById: scope.userId },
                {
                    asset: {
                        allocations: {
                            some: { userId: scope.userId },
                        },
                    },
                },
            ];
        }
        return prisma.assetMovement.findMany({
            where,
            include: {
                asset: assetBriefSelect,
                movedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
            orderBy: { movementDate: "desc" },
        });
    }
    static async employeeReport(targetUserId, scope) {
        if (scope.role === "STAFF" && scope.userId !== targetUserId) {
            throw new HttpError(403, "You can only view your own employee report");
        }
        const employee = await prisma.user.findUnique({
            where: { id: targetUserId },
            include: { department: true },
        });
        if (!employee)
            throw new HttpError(404, "Employee not found");
        const [allocations, movements, maintenance, currentAssets] = await Promise.all([
            prisma.assetAllocation.findMany({
                where: { userId: targetUserId },
                include: {
                    asset: { include: { category: true, department: true } },
                    user: userSelect,
                },
                orderBy: { assignedDate: "desc" },
            }),
            prisma.assetMovement.findMany({
                where: {
                    OR: [
                        { movedById: targetUserId },
                        { asset: { allocations: { some: { userId: targetUserId } } } },
                    ],
                },
                include: {
                    asset: assetBriefSelect,
                    movedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
                },
                orderBy: { movementDate: "desc" },
            }),
            prisma.maintenanceRecord.findMany({
                where: { reportedById: targetUserId },
                include: {
                    asset: { select: { id: true, assetTag: true, name: true, status: true } },
                    reportedBy: reporterSelect,
                },
                orderBy: { reportedDate: "desc" },
            }),
            prisma.asset.findMany({
                where: {
                    allocations: { some: { userId: targetUserId, returnedDate: null } },
                },
                include: { category: true, department: true },
                orderBy: { name: "asc" },
            }),
        ]);
        return {
            employee: {
                id: employee.id,
                firstName: employee.firstName,
                lastName: employee.lastName,
                email: employee.email,
                role: employee.role,
                department: employee.department,
            },
            summary: {
                activeAllocations: allocations.filter((a) => !a.returnedDate).length,
                totalAllocations: allocations.length,
                movements: movements.length,
                maintenanceReports: maintenance.length,
                currentAssets: currentAssets.length,
            },
            currentAssets,
            allocations,
            movements,
            maintenance,
        };
    }
    static async assetReport(assetId, scope) {
        const asset = await prisma.asset.findUnique({
            where: { id: assetId },
            include: { category: true, department: true },
        });
        if (!asset)
            throw new HttpError(404, "Asset not found");
        if (scope.role === "STAFF") {
            const hasAccess = await prisma.assetAllocation.findFirst({
                where: { assetId, userId: scope.userId },
            });
            if (!hasAccess) {
                throw new HttpError(403, "You can only view reports for assets assigned to you");
            }
        }
        const [allocations, movements, maintenance] = await Promise.all([
            prisma.assetAllocation.findMany({
                where: { assetId },
                include: {
                    asset: { include: { category: true, department: true } },
                    user: userSelect,
                },
                orderBy: { assignedDate: "desc" },
            }),
            prisma.assetMovement.findMany({
                where: { assetId },
                include: {
                    asset: assetBriefSelect,
                    movedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
                },
                orderBy: { movementDate: "desc" },
            }),
            prisma.maintenanceRecord.findMany({
                where: { assetId },
                include: {
                    asset: { select: { id: true, assetTag: true, name: true, status: true } },
                    reportedBy: reporterSelect,
                },
                orderBy: { reportedDate: "desc" },
            }),
        ]);
        return {
            asset,
            summary: {
                totalAllocations: allocations.length,
                activeAllocation: allocations.filter((a) => !a.returnedDate).length,
                totalMovements: movements.length,
                totalMaintenance: maintenance.length,
            },
            allocations,
            movements,
            maintenance,
        };
    }
}
