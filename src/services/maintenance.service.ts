import { HttpError } from "../utils/HttpError.js";
import prisma from "../../prisma/index.js";
import { StatusHistoryService } from "./status-history.service.js";

const reporterSelect = {
  select: { id: true, firstName: true, lastName: true, email: true },
};

const assetSelect = {
  select: { id: true, assetTag: true, name: true, status: true },
};

export class MaintenanceService {
  static async create(
    data: {
      assetId: string;
      issue: string;
      description?: string;
    },
    reportedById: string,
    role: "ADMIN" | "STAFF"
  ) {
    const asset = await prisma.asset.findUnique({ where: { id: data.assetId } });
    if (!asset) throw new HttpError(404, "Asset not found");

    if (role === "STAFF") {
      const allocation = await prisma.assetAllocation.findFirst({
        where: { assetId: data.assetId, userId: reportedById, returnedDate: null },
      });
      if (!allocation) {
        throw new HttpError(403, "You can only report issues for assets assigned to you");
      }
    }

    const fromStatus = asset.status;

    const [record] = await prisma.$transaction([
      prisma.maintenanceRecord.create({
        data: { ...data, reportedById },
        include: { asset: assetSelect, reportedBy: reporterSelect },
      }),
      prisma.asset.update({
        where: { id: data.assetId },
        data: { status: "MAINTENANCE" },
      }),
    ]);

    await StatusHistoryService.log({
      assetId: data.assetId,
      fromStatus,
      toStatus: "MAINTENANCE",
      action: "MAINTENANCE_START",
      changedById: reportedById,
      description: `Maintenance reported: ${data.issue}`,
    });

    return record;
  }

  static async getAll(
    filters: { status?: string } = {},
    scope?: { userId: string; role: "ADMIN" | "STAFF" }
  ) {
    const where: Record<string, unknown> = {};

    if (filters.status) {
      where.status = filters.status as "PENDING" | "IN_PROGRESS" | "COMPLETED";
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
      include: { asset: assetSelect, reportedBy: reporterSelect },
      orderBy: { reportedDate: "desc" },
    });
  }

  static async updateStatus(
    id: string,
    status: "PENDING" | "IN_PROGRESS" | "COMPLETED",
    changedById?: string,
    cost?: number
  ) {
    const record = await prisma.maintenanceRecord.findUnique({
      where: { id },
      include: { asset: true },
    });
    if (!record) throw new HttpError(404, "Maintenance record not found");

    const updated = await prisma.maintenanceRecord.update({
      where: { id },
      data: {
        status,
        cost,
        completedDate: status === "COMPLETED" ? new Date() : undefined,
      },
      include: { asset: true, reportedBy: reporterSelect },
    });

    if (status === "COMPLETED" && record.asset) {
      const activeAllocation = await prisma.assetAllocation.findFirst({
        where: { assetId: record.assetId, returnedDate: null },
      });

      const fromStatus = record.asset.status;
      const toStatus = activeAllocation ? "ASSIGNED" : "AVAILABLE";

      await prisma.asset.update({
        where: { id: record.assetId },
        data: { status: toStatus },
      });

      await StatusHistoryService.log({
        assetId: record.assetId,
        fromStatus,
        toStatus,
        action: "MAINTENANCE_COMPLETE",
        changedById,
        description: `Maintenance completed: ${record.issue}`,
      });
    }

    return updated;
  }

  static async update(
    id: string,
    data: {
      issue?: string;
      description?: string;
      status?: "PENDING" | "IN_PROGRESS" | "COMPLETED";
      cost?: number;
    }
  ) {
    const record = await prisma.maintenanceRecord.findUnique({ where: { id } });
    if (!record) throw new HttpError(404, "Maintenance record not found");

    return prisma.maintenanceRecord.update({
      where: { id },
      data: {
        ...data,
        completedDate: data.status === "COMPLETED" ? new Date() : undefined,
      },
      include: { asset: assetSelect, reportedBy: reporterSelect },
    });
  }

  static async delete(id: string, changedById?: string) {
    const record = await prisma.maintenanceRecord.findUnique({
      where: { id },
      include: { asset: true },
    });
    if (!record) throw new HttpError(404, "Maintenance record not found");

    await prisma.maintenanceRecord.delete({ where: { id } });

    const activeAllocation = await prisma.assetAllocation.findFirst({
      where: { assetId: record.assetId, returnedDate: null },
    });

    const pendingMaintenance = await prisma.maintenanceRecord.count({
      where: {
        assetId: record.assetId,
        status: { in: ["PENDING", "IN_PROGRESS"] },
        id: { not: id },
      },
    });

    if (!pendingMaintenance && record.asset) {
      const fromStatus = record.asset.status;
      const toStatus = activeAllocation ? "ASSIGNED" : "AVAILABLE";

      await prisma.asset.update({
        where: { id: record.assetId },
        data: { status: toStatus },
      });

      if (fromStatus !== toStatus) {
        await StatusHistoryService.log({
          assetId: record.assetId,
          fromStatus,
          toStatus,
          action: "MAINTENANCE_REMOVED",
          changedById,
          description: "Maintenance record deleted, status restored",
        });
      }
    }

    return { message: "Maintenance record deleted" };
  }
}
