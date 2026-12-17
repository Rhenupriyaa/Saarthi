-- AlterTable: extend existing staffing settings audit trail to capture all school settings changes.
ALTER TABLE "StaffingSettingsAuditEntry"
ADD COLUMN "previousSchoolName" TEXT,
ADD COLUMN "updatedSchoolName" TEXT,
ADD COLUMN "previousIrregularAbsenceConsecutiveDays" INTEGER,
ADD COLUMN "updatedIrregularAbsenceConsecutiveDays" INTEGER,
ADD COLUMN "previousIrregularAbsenceRollingDays" INTEGER,
ADD COLUMN "updatedIrregularAbsenceRollingDays" INTEGER,
ADD COLUMN "previousIrregularAbsenceRollingWindowDays" INTEGER,
ADD COLUMN "updatedIrregularAbsenceRollingWindowDays" INTEGER,
ADD COLUMN "changedFields" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
