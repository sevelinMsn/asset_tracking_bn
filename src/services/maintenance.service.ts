import { HttpError } from "../utils/HttpError.js";
import prisma from "../../prisma/index.js";
import { StatusHistoryService } from "./status-history.service.js";
import { OPEN_MAINTENANCE_STATUSES } from "../utils/maintenance-status.js";
import type { RepairRoleType } from "@prisma/client";

const userSelect = {
  select: { id: true, firstName: true, lastName: true, email: true },
};

const assetSelect = {
  select: {
    id: true,
    assetTag: true,
    name: true,
    status: true,
    allocations: {
      where: { returnedDate: null },
      take: 1,
      select: {
        user: userSelect,
      },
    },
  },
};

const recordInclude = {
  asset: assetSelect,
  reportedBy: userSelect,
  assignedTo: userSelect,
  assignedBy: userSelect,
  handedOverBy: userSelect,
  resolvedBy: userSelect,
  adminApprovedBy: userSelect,
  ownerConfirmedBy: userSelect,
  attachments: {
    include: { uploadedBy: userSelect },
    orderBy: { createdAt: "asc" as const },
  },
};

type Role = "ADMIN" | "STAFF";

async function getActiveAssigneeId(assetId: string) {
  const allocation = await prisma.assetAllocation.findFirst({
    where: { assetId, returnedDate: null },
    select: { userId: true },
  });
  return allocation?.userId ?? null;
}

async function assertStaffAssigned(assetId: string, userId: string) {
  const allocation = await prisma.assetAllocation.findFirst({
    where: { assetId, userId, returnedDate: null },
  });
  if (!allocation) {
    throw new HttpError(403, "You can only act on assets assigned to you");
  }
}

async function getRecordOrThrow(id: string) {
  const record = await prisma.maintenanceRecord.findUnique({
    where: { id },
    include: { asset: true },
  });
  if (!record) throw new HttpError(404, "Maintenance record not found");
  return record;
}

function assertAdmin(role: Role, message: string) {
  if (role !== "ADMIN") {
    throw new HttpError(403, message);
  }
}

function assertAssignedRepairPerson(
  record: { assignedToId: string | null },
  userId: string,
  role: Role,
  message = "Only the assigned repair personnel can perform this action"
) {
  if (role === "ADMIN") return;
  if (record.assignedToId !== userId) {
    throw new HttpError(403, message);
  }
}

async function assertNoOpenMaintenance(assetId: string, excludeId?: string) {
  const open = await prisma.maintenanceRecord.findFirst({
    where: {
      assetId,
      status: { in: [...OPEN_MAINTENANCE_STATUSES] },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
  if (open) {
    throw new HttpError(409, "This asset already has an open maintenance request");
  }
}

async function restoreAssetStatus(assetId: string, changedById?: string, description?: string) {
  const asset = await prisma.asset.findUnique({ where: { id: assetId } });
  if (!asset) return;

  const activeAllocation = await prisma.assetAllocation.findFirst({
    where: { assetId, returnedDate: null },
  });
  const toStatus = activeAllocation ? "ASSIGNED" : "AVAILABLE";

  if (asset.status === toStatus) return;

  await prisma.asset.update({
    where: { id: assetId },
    data: { status: toStatus },
  });

  await StatusHistoryService.log({
    assetId,
    fromStatus: asset.status,
    toStatus,
    action: "MAINTENANCE_COMPLETE",
    changedById,
    description,
  });
}

export class MaintenanceService {
  static async create(
    data: { assetId: string; issue: string; description?: string },
    reportedById: string,
    role: Role
  ) {
    const asset = await prisma.asset.findUnique({ where: { id: data.assetId } });
    if (!asset) throw new HttpError(404, "Asset not found");

    if (role === "STAFF") {
      await assertStaffAssigned(data.assetId, reportedById);
    }

    await assertNoOpenMaintenance(data.assetId);

    return prisma.maintenanceRecord.create({
      data: { ...data, reportedById, status: "REPORTED" },
      include: recordInclude,
    });
  }

  static async getById(id: string, scope?: { userId: string; role: Role }) {
    const record = await prisma.maintenanceRecord.findUnique({
      where: { id },
      include: recordInclude,
    });
    if (!record) throw new HttpError(404, "Maintenance record not found");

    if (scope?.role === "STAFF") {
      const assigneeId = await getActiveAssigneeId(record.assetId);
      const canView =
        record.reportedById === scope.userId ||
        record.assignedToId === scope.userId ||
        assigneeId === scope.userId;
      if (!canView) {
        throw new HttpError(403, "You do not have access to this maintenance record");
      }
    }

    return record;
  }

  static async getAll(
    filters: { status?: string } = {},
    scope?: { userId: string; role: Role }
  ) {
    const where: Record<string, unknown> = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (scope?.role === "STAFF") {
      where.OR = [
        { reportedById: scope.userId },
        { assignedToId: scope.userId },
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
      include: recordInclude,
      orderBy: { reportedDate: "desc" },
    });
  }

  static async assign(
    id: string,
    assignerId: string,
    role: Role,
    data: {
      assignedToId: string;
      repairRoleType: RepairRoleType;
      externalProviderName?: string;
      assignmentNotes?: string;
    }
  ) {
    assertAdmin(role, "Only administrators can assign maintenance tasks");

    const record = await getRecordOrThrow(id);
    if (record.status !== "REPORTED") {
      throw new HttpError(400, "Only reported issues can be assigned for repair");
    }

    const assignee = await prisma.user.findUnique({ where: { id: data.assignedToId } });
    if (!assignee) throw new HttpError(404, "Assigned repair personnel not found");

    if (
      (data.repairRoleType === "VENDOR" || data.repairRoleType === "SERVICE_PROVIDER") &&
      !data.externalProviderName?.trim()
    ) {
      throw new HttpError(400, "External provider name is required for vendors and service providers");
    }

    return prisma.maintenanceRecord.update({
      where: { id },
      data: {
        status: "ASSIGNED",
        assignedToId: data.assignedToId,
        assignedById: assignerId,
        assignedAt: new Date(),
        repairRoleType: data.repairRoleType,
        externalProviderName: data.externalProviderName?.trim() || null,
        assignmentNotes: data.assignmentNotes,
      },
      include: recordInclude,
    });
  }

  static async handover(
    id: string,
    userId: string,
    role: Role,
    data: { notes?: string }
  ) {
    const record = await getRecordOrThrow(id);
    if (record.status !== "ASSIGNED") {
      throw new HttpError(400, "Asset can only be handed over after a repair task has been assigned");
    }

    assertAssignedRepairPerson(
      record,
      userId,
      role,
      "Only the assigned repair personnel can acknowledge asset handover"
    );

    const now = new Date();
    const fromStatus = record.asset.status;

    const [updated] = await prisma.$transaction([
      prisma.maintenanceRecord.update({
        where: { id },
        data: {
          status: "IN_REPAIR",
          handedOverById: userId,
          handedOverAt: now,
          handoverAcknowledgedAt: now,
          handoverNotes: data.notes,
        },
        include: recordInclude,
      }),
      prisma.asset.update({
        where: { id: record.assetId },
        data: { status: "MAINTENANCE" },
      }),
    ]);

    await StatusHistoryService.log({
      assetId: record.assetId,
      fromStatus,
      toStatus: "MAINTENANCE",
      action: "MAINTENANCE_START",
      changedById: userId,
      description: `Asset handed over for repair: ${record.issue}`,
    });

    return updated;
  }

  static async resolve(
    id: string,
    userId: string,
    role: Role,
    data: { repairNotes?: string; cost?: number }
  ) {
    const record = await getRecordOrThrow(id);
    if (record.status !== "IN_REPAIR") {
      throw new HttpError(400, "Only in-repair maintenance can be marked as resolved");
    }

    assertAssignedRepairPerson(
      record,
      userId,
      role,
      "Only the assigned repair personnel can mark repairs as resolved"
    );

    return prisma.maintenanceRecord.update({
      where: { id },
      data: {
        status: "RESOLVED",
        resolvedById: userId,
        resolvedAt: new Date(),
        repairNotes: data.repairNotes,
        cost: data.cost,
      },
      include: recordInclude,
    });
  }

  static async adminApprove(id: string, userId: string, role: Role) {
    assertAdmin(role, "Only administrators can approve maintenance completion");

    const record = await getRecordOrThrow(id);
    if (record.status !== "RESOLVED") {
      throw new HttpError(400, "Only resolved maintenance can be approved by an administrator");
    }

    return prisma.maintenanceRecord.update({
      where: { id },
      data: {
        status: "PENDING_OWNER_CONFIRMATION",
        adminApprovedById: userId,
        adminApprovedAt: new Date(),
        adminRejectedAt: null,
        adminRejectionReason: null,
      },
      include: recordInclude,
    });
  }

  static async adminReject(
    id: string,
    userId: string,
    role: Role,
    data: { reason: string }
  ) {
    assertAdmin(role, "Only administrators can reject maintenance completion");

    const record = await getRecordOrThrow(id);
    if (record.status !== "RESOLVED") {
      throw new HttpError(400, "Only resolved maintenance can be rejected by an administrator");
    }

    return prisma.maintenanceRecord.update({
      where: { id },
      data: {
        status: "IN_REPAIR",
        adminRejectedAt: new Date(),
        adminRejectionReason: data.reason,
        adminApprovedById: null,
        adminApprovedAt: null,
        resolvedById: null,
        resolvedAt: null,
        repairNotes: null,
      },
      include: recordInclude,
    });
  }

  static async ownerConfirm(id: string, userId: string, role: Role) {
    const record = await getRecordOrThrow(id);
    if (record.status !== "PENDING_OWNER_CONFIRMATION") {
      throw new HttpError(400, "Maintenance is not awaiting owner confirmation");
    }

    const assigneeId = await getActiveAssigneeId(record.assetId);
    if (role === "STAFF" && assigneeId !== userId) {
      throw new HttpError(403, "Only the assigned asset owner can confirm receipt");
    }

    const now = new Date();

    const [updated] = await prisma.$transaction([
      prisma.maintenanceRecord.update({
        where: { id },
        data: {
          status: "COMPLETED",
          ownerConfirmedById: userId,
          ownerConfirmedAt: now,
          completedDate: now,
          closedAt: now,
          ownerRejectedAt: null,
          ownerRejectionReason: null,
        },
        include: recordInclude,
      }),
    ]);

    await restoreAssetStatus(
      record.assetId,
      userId,
      `Maintenance completed and accepted: ${record.issue}`
    );

    return updated;
  }

  static async ownerReject(
    id: string,
    userId: string,
    role: Role,
    data: { reason: string }
  ) {
    const record = await getRecordOrThrow(id);
    if (record.status !== "PENDING_OWNER_CONFIRMATION") {
      throw new HttpError(400, "Maintenance is not awaiting owner confirmation");
    }

    const assigneeId = await getActiveAssigneeId(record.assetId);
    if (role === "STAFF" && assigneeId !== userId) {
      throw new HttpError(403, "Only the assigned asset owner can reject the repair");
    }

    return prisma.maintenanceRecord.update({
      where: { id },
      data: {
        status: "IN_REPAIR",
        ownerRejectedAt: new Date(),
        ownerRejectionReason: data.reason,
        ownerConfirmedById: null,
        ownerConfirmedAt: null,
        adminApprovedById: null,
        adminApprovedAt: null,
      },
      include: recordInclude,
    });
  }

  static async addAttachments(
    id: string,
    userId: string,
    role: Role,
    files: Express.Multer.File[]
  ) {
    const record = await getRecordOrThrow(id);

    if (role === "STAFF") {
      const canUpload =
        record.reportedById === userId ||
        record.assignedToId === userId ||
        (await getActiveAssigneeId(record.assetId)) === userId;
      if (!canUpload) {
        throw new HttpError(403, "You cannot upload attachments for this maintenance record");
      }
    }

    if (!files.length) {
      throw new HttpError(400, "No files uploaded");
    }

    await prisma.maintenanceAttachment.createMany({
      data: files.map((file) => ({
        maintenanceId: id,
        fileName: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        uploadedById: userId,
      })),
    });

    return this.getById(id, { userId, role });
  }

  static async getAttachment(attachmentId: string) {
    const attachment = await prisma.maintenanceAttachment.findUnique({
      where: { id: attachmentId },
      include: { maintenance: true },
    });
    if (!attachment) throw new HttpError(404, "Attachment not found");
    return attachment;
  }

  static async delete(id: string, changedById?: string) {
    const record = await getRecordOrThrow(id);

    await prisma.maintenanceRecord.delete({ where: { id } });

    const pendingMaintenance = await prisma.maintenanceRecord.count({
      where: {
        assetId: record.assetId,
        status: { in: [...OPEN_MAINTENANCE_STATUSES] },
      },
    });

    if (!pendingMaintenance && record.asset.status === "MAINTENANCE") {
      await restoreAssetStatus(
        record.assetId,
        changedById,
        "Maintenance record deleted, status restored"
      );
    }

    return { message: "Maintenance record deleted" };
  }
}
