export const OPEN_MAINTENANCE_STATUSES = [
  "REPORTED",
  "ASSIGNED",
  "IN_REPAIR",
  "RESOLVED",
  "PENDING_OWNER_CONFIRMATION",
] as const;

export type MaintenanceWorkflowStatus =
  | (typeof OPEN_MAINTENANCE_STATUSES)[number]
  | "COMPLETED";
