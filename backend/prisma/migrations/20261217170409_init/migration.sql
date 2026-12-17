-- CreateEnum
CREATE TYPE "PrimaryUserCategory" AS ENUM ('TEACHER', 'VOLUNTEER');

-- CreateEnum
CREATE TYPE "StudentGender" AS ENUM ('M', 'F', 'OTHER');

-- CreateEnum
CREATE TYPE "StudentEnrolmentStatus" AS ENUM ('ENROLLED', 'DROPPED_OUT', 'GRADUATED');

-- CreateEnum
CREATE TYPE "StudentAttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED');

-- CreateEnum
CREATE TYPE "DropoutReasonCategory" AS ENUM ('FINANCIAL_DIFFICULTIES', 'FAMILY_PROBLEMS', 'CHILD_LABOUR', 'MIGRATION_RELOCATION', 'LACK_PARENTAL_SUPPORT', 'HEALTH_ISSUES', 'TRANSPORT_ACCESS', 'EARLY_MARRIAGE', 'ACADEMIC_DIFFICULTIES', 'DISENGAGEMENT', 'OTHER', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('REPORTED', 'UNDER_FOLLOW_UP', 'VERIFIED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "FollowUpPrompt" AS ENUM ('DROPOUT', 'IRREGULAR_ATTENDANCE');

-- CreateEnum
CREATE TYPE "FollowUpOutcome" AS ENUM ('PENDING', 'CONTACTED_REJOINING', 'CONTACTED_RESISTANT', 'UNREACHABLE', 'RESOLVED');

-- CreateEnum
CREATE TYPE "TeacherAttendanceStatus" AS ENUM ('PRESENT', 'EXTERNAL_DUTY', 'ON_LEAVE', 'ABSENT', 'OTHER');

-- CreateEnum
CREATE TYPE "LeaveType" AS ENUM ('CASUAL', 'MEDICAL', 'DUTY', 'SPECIAL');

-- CreateEnum
CREATE TYPE "ActivityStatus" AS ENUM ('SUBMITTED', 'CONFIRMED', 'CANCELLED');

-- CreateTable
CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "minimumStaffingHeadcount" INTEGER NOT NULL DEFAULT 5,
    "irregularAbsenceConsecutiveDays" INTEGER NOT NULL DEFAULT 3,
    "irregularAbsenceRollingDays" INTEGER NOT NULL DEFAULT 5,
    "irregularAbsenceRollingWindowDays" INTEGER NOT NULL DEFAULT 30,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "PrimaryUserCategory" NOT NULL,
    "isAuthorisedSchoolLead" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "teacherCode" TEXT NOT NULL,
    "subjects" TEXT[],
    "assignedClasses" TEXT[],
    "contactNumber" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Student" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "studentCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "className" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "gender" "StudentGender" NOT NULL,
    "dob" DATE NOT NULL,
    "guardianName" TEXT NOT NULL,
    "contactNumber" TEXT NOT NULL,
    "enrolmentStatus" "StudentEnrolmentStatus" NOT NULL DEFAULT 'ENROLLED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentAttendanceEntry" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "StudentAttendanceStatus" NOT NULL,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentAttendanceEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentAttendanceAuditEntry" (
    "id" TEXT NOT NULL,
    "attendanceEntryId" TEXT NOT NULL,
    "previousStatus" "StudentAttendanceStatus",
    "updatedStatus" "StudentAttendanceStatus" NOT NULL,
    "changedById" TEXT NOT NULL,
    "isSameDayEdit" BOOLEAN NOT NULL,
    "isLeadApproved" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentAttendanceAuditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DropoutRecord" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "dropoutDate" DATE NOT NULL,
    "reasonCategory" "DropoutReasonCategory" NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL,
    "recordedById" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DropoutRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReasonAuditEntry" (
    "id" TEXT NOT NULL,
    "dropoutRecordId" TEXT NOT NULL,
    "previousReason" "DropoutReasonCategory" NOT NULL,
    "updatedReason" "DropoutReasonCategory" NOT NULL,
    "previousVerification" "VerificationStatus" NOT NULL,
    "updatedVerification" "VerificationStatus" NOT NULL,
    "changedById" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "ReasonAuditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FollowUpRecord" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "dropoutRecordId" TEXT,
    "promptedBy" "FollowUpPrompt",
    "date" DATE NOT NULL,
    "responsibleStaff" TEXT NOT NULL,
    "actionTaken" TEXT NOT NULL,
    "outcome" "FollowUpOutcome" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FollowUpRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReEnrolmentRecord" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "reEnrolmentDate" DATE NOT NULL,
    "recordedById" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReEnrolmentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherAttendanceEntry" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "TeacherAttendanceStatus" NOT NULL,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherAttendanceEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaveRecord" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "leaveType" "LeaveType" NOT NULL,
    "reason" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeaveRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalActivity" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organisingInstitution" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "status" "ActivityStatus" NOT NULL DEFAULT 'SUBMITTED',
    "submittedById" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExternalActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherAssignment" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "confirmedById" TEXT NOT NULL,
    "confirmedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hasStaffingWarningOverride" BOOLEAN NOT NULL DEFAULT false,
    "staffingOverrideReason" TEXT,
    "hasConflictOverride" BOOLEAN NOT NULL DEFAULT false,
    "conflictOverrideReason" TEXT,

    CONSTRAINT "TeacherAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_schoolId_idx" ON "User"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherProfile_userId_key" ON "TeacherProfile"("userId");

-- CreateIndex
CREATE INDEX "TeacherProfile_schoolId_idx" ON "TeacherProfile"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherProfile_schoolId_teacherCode_key" ON "TeacherProfile"("schoolId", "teacherCode");

-- CreateIndex
CREATE INDEX "Student_schoolId_className_section_idx" ON "Student"("schoolId", "className", "section");

-- CreateIndex
CREATE UNIQUE INDEX "Student_schoolId_studentCode_key" ON "Student"("schoolId", "studentCode");

-- CreateIndex
CREATE INDEX "StudentAttendanceEntry_schoolId_date_idx" ON "StudentAttendanceEntry"("schoolId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "StudentAttendanceEntry_studentId_date_key" ON "StudentAttendanceEntry"("studentId", "date");

-- CreateIndex
CREATE INDEX "StudentAttendanceAuditEntry_attendanceEntryId_changedAt_idx" ON "StudentAttendanceAuditEntry"("attendanceEntryId", "changedAt");

-- CreateIndex
CREATE INDEX "DropoutRecord_schoolId_studentId_dropoutDate_idx" ON "DropoutRecord"("schoolId", "studentId", "dropoutDate");

-- CreateIndex
CREATE INDEX "ReasonAuditEntry_dropoutRecordId_changedAt_idx" ON "ReasonAuditEntry"("dropoutRecordId", "changedAt");

-- CreateIndex
CREATE INDEX "FollowUpRecord_schoolId_studentId_date_idx" ON "FollowUpRecord"("schoolId", "studentId", "date");

-- CreateIndex
CREATE INDEX "ReEnrolmentRecord_schoolId_studentId_reEnrolmentDate_idx" ON "ReEnrolmentRecord"("schoolId", "studentId", "reEnrolmentDate");

-- CreateIndex
CREATE INDEX "TeacherAttendanceEntry_schoolId_date_idx" ON "TeacherAttendanceEntry"("schoolId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherAttendanceEntry_teacherId_date_key" ON "TeacherAttendanceEntry"("teacherId", "date");

-- CreateIndex
CREATE INDEX "LeaveRecord_schoolId_teacherId_startDate_endDate_idx" ON "LeaveRecord"("schoolId", "teacherId", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "ExternalActivity_schoolId_status_startDate_idx" ON "ExternalActivity"("schoolId", "status", "startDate");

-- CreateIndex
CREATE INDEX "TeacherAssignment_schoolId_teacherId_idx" ON "TeacherAssignment"("schoolId", "teacherId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherAssignment_activityId_teacherId_key" ON "TeacherAssignment"("activityId", "teacherId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherProfile" ADD CONSTRAINT "TeacherProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherProfile" ADD CONSTRAINT "TeacherProfile_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Student" ADD CONSTRAINT "Student_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAttendanceEntry" ADD CONSTRAINT "StudentAttendanceEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAttendanceEntry" ADD CONSTRAINT "StudentAttendanceEntry_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAttendanceEntry" ADD CONSTRAINT "StudentAttendanceEntry_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAttendanceAuditEntry" ADD CONSTRAINT "StudentAttendanceAuditEntry_attendanceEntryId_fkey" FOREIGN KEY ("attendanceEntryId") REFERENCES "StudentAttendanceEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAttendanceAuditEntry" ADD CONSTRAINT "StudentAttendanceAuditEntry_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropoutRecord" ADD CONSTRAINT "DropoutRecord_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropoutRecord" ADD CONSTRAINT "DropoutRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropoutRecord" ADD CONSTRAINT "DropoutRecord_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReasonAuditEntry" ADD CONSTRAINT "ReasonAuditEntry_dropoutRecordId_fkey" FOREIGN KEY ("dropoutRecordId") REFERENCES "DropoutRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReasonAuditEntry" ADD CONSTRAINT "ReasonAuditEntry_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUpRecord" ADD CONSTRAINT "FollowUpRecord_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUpRecord" ADD CONSTRAINT "FollowUpRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUpRecord" ADD CONSTRAINT "FollowUpRecord_dropoutRecordId_fkey" FOREIGN KEY ("dropoutRecordId") REFERENCES "DropoutRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUpRecord" ADD CONSTRAINT "FollowUpRecord_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReEnrolmentRecord" ADD CONSTRAINT "ReEnrolmentRecord_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReEnrolmentRecord" ADD CONSTRAINT "ReEnrolmentRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReEnrolmentRecord" ADD CONSTRAINT "ReEnrolmentRecord_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAttendanceEntry" ADD CONSTRAINT "TeacherAttendanceEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAttendanceEntry" ADD CONSTRAINT "TeacherAttendanceEntry_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAttendanceEntry" ADD CONSTRAINT "TeacherAttendanceEntry_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveRecord" ADD CONSTRAINT "LeaveRecord_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveRecord" ADD CONSTRAINT "LeaveRecord_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveRecord" ADD CONSTRAINT "LeaveRecord_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalActivity" ADD CONSTRAINT "ExternalActivity_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalActivity" ADD CONSTRAINT "ExternalActivity_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "ExternalActivity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAssignment" ADD CONSTRAINT "TeacherAssignment_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
