import prisma from "../../prisma/index.js";

type AssetStatus = "AVAILABLE" | "ASSIGNED" | "MAINTENANCE" | "RETIRED";

export class StatusHistoryService {
  static async log(data: {
    assetId: string;
    fromStatus?: AssetStatus | null;
    toStatus: AssetStatus;
    action: string;
    changedById?: string;
    description?: string;
  }) {
    return prisma.assetStatusHistory.create({
      data: {
        assetId: data.assetId,
        fromStatus: data.fromStatus ?? undefined,
        toStatus: data.toStatus,
        action: data.action,
        changedById: data.changedById,
        description: data.description,
      },
    });
  }
}
