-- Assign maintenance tasks to repair personnel with role types

CREATE TYPE "RepairRoleType" AS ENUM (
  'MAINTENANCE_OFFICER',
  'IT_SUPPORT',
  'TECHNICIAN',
  'ENGINEER',
  'VENDOR',
  'SERVICE_PROVIDER'
);

ALTER TYPE "MaintenanceStatus" ADD VALUE IF NOT EXISTS 'ASSIGNED' BEFORE 'IN_REPAIR';

ALTER TABLE "MaintenanceRecord" ADD COLUMN "assignedToId" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "assignedById" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "assignedAt" TIMESTAMP(3);
ALTER TABLE "MaintenanceRecord" ADD COLUMN "repairRoleType" "RepairRoleType";
ALTER TABLE "MaintenanceRecord" ADD COLUMN "externalProviderName" TEXT;
ALTER TABLE "MaintenanceRecord" ADD COLUMN "assignmentNotes" TEXT;

ALTER TABLE "MaintenanceRecord" ADD CONSTRAINT "MaintenanceRecord_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MaintenanceRecord" ADD CONSTRAINT "MaintenanceRecord_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
