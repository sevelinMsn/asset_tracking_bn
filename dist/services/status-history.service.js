import prisma from "../../prisma/index.js";
export class StatusHistoryService {
    static async log(data) {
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
