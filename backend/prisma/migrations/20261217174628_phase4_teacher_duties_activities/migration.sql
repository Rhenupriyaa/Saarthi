-- CreateEnum
CREATE TYPE "TeacherAssignmentStatus" AS ENUM ('CONFIRMED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ActivityReportStatus" AS ENUM ('SUBMITTED', 'REVIEWED', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "TeacherAssignment" ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "completedById" TEXT,
ADD COLUMN     "completionNotes" TEXT,
ADD COLUMN     "status" "TeacherAssignmentStatus" NOT NULL DEFAULT 'CONFIRMED';

-- CreateTable
CREATE TABLE "TeacherAttendanceAuditEntry" (
    "id" TEXT NOT NULL,
    "attendanceEntryId" TEXT NOT NULL,
    "previousStatus" "TeacherAttendanceStatus",
    "updatedStatus" "TeacherAttendanceStatus" NOT NULL,
    "changedById" TEXT NOT NULL,
    "isSameDayEdit" BOOLEAN NOT NULL,
    "isLeadApproved" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeacherAttendanceAuditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalDutyAuditEntry" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "changedById" TEXT NOT NULL,
    "teacherId" TEXT,
    "notes" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExternalDutyAuditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityReport" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "submittedById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "category" TEXT NOT NULL,
    "details" TEXT,
    "status" "ActivityReportStatus" NOT NULL DEFAULT 'SUBMITTED',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityReportAuditEntry" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "previousStatus" "ActivityReportStatus",
    "updatedStatus" "ActivityReportStatus",
    "changedById" TEXT NOT NULL,
    "notes" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityReportAuditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffingSettingsAuditEntry" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "previousMinimumStaffingHeadcount" INTEGER NOT NULL,
    "updatedMinimumStaffingHeadcount" INTEGER NOT NULL,
    "changedById" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffingSettingsAuditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeacherAttendanceAuditEntry_attendanceEntryId_changedAt_idx" ON "TeacherAttendanceAuditEntry"("attendanceEntryId", "changedAt");

-- CreateIndex
CREATE INDEX "ExternalDutyAuditEntry_activityId_changedAt_idx" ON "ExternalDutyAuditEntry"("activityId", "changedAt");

-- CreateIndex
CREATE INDEX "ActivityReport_schoolId_date_idx" ON "ActivityReport"("schoolId", "date");

-- CreateIndex
CREATE INDEX "ActivityReport_submittedById_idx" ON "ActivityReport"("submittedById");

-- CreateIndex
CREATE INDEX "ActivityReportAuditEntry_reportId_changedAt_idx" ON "ActivityReportAuditEntry"("reportId", "changedAt");

-- CreateIndex
CREATE INDEX "StaffingSettingsAuditEntry_schoolId_changedAt_idx" ON "StaffingSettingsAuditEntry"("schoolId", "changedAt");

-- AddForeignKey
ALTER TABLE "TeacherAttendanceAuditEntry" ADD CONSTRAINT "TeacherAttendanceAuditEntry_attendanceEntryId_fkey" FOREIGN KEY ("attendanceEntryId") REFERENCES "TeacherAttendanceEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAttendanceAuditEntry" ADD CONSTRAINT "TeacherAttendanceAuditEntry_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDutyAuditEntry" ADD CONSTRAINT "ExternalDutyAuditEntry_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "ExternalActivity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDutyAuditEntry" ADD CONSTRAINT "ExternalDutyAuditEntry_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_completedById_fkey" FOREIGN KEY ("completedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityReport" ADD CONSTRAINT "ActivityReport_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityReport" ADD CONSTRAINT "ActivityReport_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityReport" ADD CONSTRAINT "ActivityReport_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityReportAuditEntry" ADD CONSTRAINT "ActivityReportAuditEntry_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "ActivityReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityReportAuditEntry" ADD CONSTRAINT "ActivityReportAuditEntry_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffingSettingsAuditEntry" ADD CONSTRAINT "StaffingSettingsAuditEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffingSettingsAuditEntry" ADD CONSTRAINT "StaffingSettingsAuditEntry_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
