-- Maintenance workflow: expanded status enum and workflow fields

CREATE TYPE "MaintenanceStatus_new" AS ENUM (
  'REPORTED',
  'IN_REPAIR',
  'RESOLVED',
  'PENDING_OWNER_CONFIRMATION',
  'COMPLETED'
);

ALTER TABLE "MaintenanceRecord" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "MaintenanceRecord"
ALTER COLUMN "status" TYPE "MaintenanceStatus_new"
USING (
  CASE "status"::text
    WHEN 'PENDING' THEN 'REPORTED'
    WHEN 'IN_PROGRESS' THEN 'IN_REPAIR'
    WHEN 'COMPLETED' THEN 'COMPLETED'
    ELSE 'REPORTED'
  END
)::"MaintenanceStatus_new";

DROP TYPE "MaintenanceStatus";
ALTER TYPE "MaintenanceStatus_new" RENAME TO "MaintenanceStatus";
ALTER TABLE "MaintenanceRecord" ALTER COLUMN "status" SET DEFAULT 'REPORTED';

ALTER TABLE "MaintenanceRecord" ADD COLUMN "closedAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "handedOverById" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "handedOverAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "handoverAcknowledgedAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "handoverNotes" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "resolvedById" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "resolvedAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "repairNotes" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "adminApprovedById" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "adminApprovedAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "adminRejectedAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "adminRejectionReason" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "ownerConfirmedById" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "ownerConfirmedAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "ownerRejectedAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "ownerRejectionReason" TEXT;

CREATE TABLE "MaintenanceAttachment" (
    "id" TEXT NOT NULL,
    "maintenanceId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MaintenanceAttachment_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "MaintenanceRecord" ADD CONSTRAINT "MaintenanceRecord_handedOverById_fkey" FOREIGN KEY ("handedOverById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MaintenanceRecord" ADD CONSTRAINT "MaintenanceRecord_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MaintenanceRecord" ADD CONSTRAINT "MaintenanceRecord_adminApprovedById_fkey" FOREIGN KEY ("adminApprovedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MaintenanceRecord" ADD CONSTRAINT "MaintenanceRecord_ownerConfirmedById_fkey" FOREIGN KEY ("ownerConfirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MaintenanceAttachment" ADD CONSTRAINT "MaintenanceAttachment_maintenanceId_fkey" FOREIGN KEY ("maintenanceId") REFERENCES "MaintenanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MaintenanceAttachment" ADD CONSTRAINT "MaintenanceAttachment_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
