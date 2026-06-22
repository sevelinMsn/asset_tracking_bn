-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN     "fromStatus" TEXT,
ADD COLUMN     "toStatus" TEXT;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
