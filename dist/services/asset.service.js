import { HttpError } from "../utils/HttpError.js";
import prisma from "../../prisma/index.js";
import { StatusHistoryService } from "./status-history.service.js";
const userBriefSelect = {
    select: { id: true, firstName: true, lastName: true, email: true },
};
const allocationInclude = {
    user: userBriefSelect,
    assignedBy: { select: { id: true, firstName: true, lastName: true } },
    returnedBy: { select: { id: true, firstName: true, lastName: true } },
};
export class AssetService {
    static async create(data) {
        return prisma.asset.create({
            data: {
                ...data,
                purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : undefined,
            },
            include: { category: true, department: true },
        });
    }
    static async getAll(filters = {}, userId) {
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
        if (filters.assignedToMe && userId) {
            where.allocations = {
                some: { userId, returnedDate: null },
            };
        }
        return prisma.asset.findMany({
            where,
            include: {
                category: true,
                department: true,
                allocations: {
                    where: { returnedDate: null },
                    include: { user: userBriefSelect },
                },
            },
            orderBy: { createdAt: "desc" },
        });
    }
    static async getById(id) {
        const asset = await prisma.asset.findUnique({
            where: { id },
            include: {
                category: true,
                department: true,
                allocations: {
                    include: allocationInclude,
                    orderBy: { assignedDate: "desc" },
                },
                movements: {
                    include: { movedBy: { select: { id: true, firstName: true, lastName: true } } },
                    orderBy: { movementDate: "desc" },
                },
                maintenances: {
                    include: { reportedBy: userBriefSelect },
                    orderBy: { reportedDate: "desc" },
                },
                statusHistory: {
                    include: { changedBy: { select: { id: true, firstName: true, lastName: true } } },
                    orderBy: { createdAt: "desc" },
                },
            },
        });
        if (!asset)
            throw new HttpError(404, "Asset not found");
        return asset;
    }
    static async update(id, data, changedById) {
        const existing = await prisma.asset.findUnique({ where: { id } });
        if (!existing)
            throw new HttpError(404, "Asset not found");
        const updated = await prisma.asset.update({
            where: { id },
            data,
            include: { category: true, department: true },
        });
        if (data.status && data.status !== existing.status) {
            await StatusHistoryService.log({
                assetId: id,
                fromStatus: existing.status,
                toStatus: data.status,
                action: "STATUS_UPDATE",
                changedById,
                description: `Status changed from ${existing.status} to ${data.status}`,
            });
        }
        return {
            asset: updated,
            statusChange: data.status && data.status !== existing.status
                ? { from: existing.status, to: data.status }
                : undefined,
        };
    }
    static async delete(id) {
        const asset = await prisma.asset.findUnique({ where: { id } });
        if (!asset)
            throw new HttpError(404, "Asset not found");
        const activeAllocation = await prisma.assetAllocation.findFirst({
            where: { assetId: id, returnedDate: null },
        });
        if (activeAllocation) {
            throw new HttpError(400, "Cannot delete asset with an active assignment. Return it first.");
        }
        await prisma.asset.delete({ where: { id } });
        return { message: "Asset deleted" };
    }
    static async assign(assetId, userId, assignedById, notes) {
        const asset = await prisma.asset.findUnique({ where: { id: assetId } });
        if (!asset)
            throw new HttpError(404, "Asset not found");
        if (asset.status !== "AVAILABLE")
            throw new HttpError(400, "Asset is not available for assignment");
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new HttpError(404, "Employee not found");
        const activeAllocation = await prisma.assetAllocation.findFirst({
            where: { assetId, returnedDate: null },
        });
        if (activeAllocation)
            throw new HttpError(400, "Asset is already assigned");
        const fromStatus = asset.status;
        const [allocation] = await prisma.$transaction([
            prisma.assetAllocation.create({
                data: { assetId, userId, assignedById, notes },
                include: {
                    ...allocationInclude,
                    asset: true,
                },
            }),
            prisma.asset.update({
                where: { id: assetId },
                data: { status: "ASSIGNED" },
            }),
        ]);
        await StatusHistoryService.log({
            assetId,
            fromStatus,
            toStatus: "ASSIGNED",
            action: "ASSIGN",
            changedById: assignedById,
            description: `Assigned to ${user.firstName} ${user.lastName}`,
        });
        return allocation;
    }
    static async returnAsset(assetId, returnedById, notes) {
        const allocation = await prisma.assetAllocation.findFirst({
            where: { assetId, returnedDate: null },
            include: { user: userBriefSelect },
        });
        if (!allocation)
            throw new HttpError(404, "No active assignment found for this asset");
        const asset = await prisma.asset.findUnique({ where: { id: assetId } });
        if (!asset)
            throw new HttpError(404, "Asset not found");
        const fromStatus = asset.status;
        const [updated] = await prisma.$transaction([
            prisma.assetAllocation.update({
                where: { id: allocation.id },
                data: {
                    returnedDate: new Date(),
                    returnedById,
                    notes: notes || allocation.notes,
                },
                include: allocationInclude,
            }),
            prisma.asset.update({
                where: { id: assetId },
                data: { status: "AVAILABLE" },
            }),
        ]);
        await StatusHistoryService.log({
            assetId,
            fromStatus,
            toStatus: "AVAILABLE",
            action: "RETURN",
            changedById: returnedById,
            description: allocation.user
                ? `Returned from ${allocation.user.firstName} ${allocation.user.lastName}`
                : "Asset returned",
        });
        return updated;
    }
    static async transfer(assetId, movedById, fromLocation, toLocation, notes) {
        const asset = await prisma.asset.findUnique({ where: { id: assetId } });
        if (!asset)
            throw new HttpError(404, "Asset not found");
        const mover = await prisma.user.findUnique({ where: { id: movedById } });
        const movement = await prisma.assetMovement.create({
            data: {
                assetId,
                movedById,
                fromLocation,
                toLocation,
                notes,
            },
            include: {
                movedBy: { select: { id: true, firstName: true, lastName: true } },
                asset: { select: { id: true, assetTag: true, name: true } },
            },
        });
        await StatusHistoryService.log({
            assetId,
            fromStatus: asset.status,
            toStatus: asset.status,
            action: "TRANSFER",
            changedById: movedById,
            description: `Moved from ${fromLocation} to ${toLocation}${mover ? ` by ${mover.firstName} ${mover.lastName}` : ""}`,
        });
        return movement;
    }
}
