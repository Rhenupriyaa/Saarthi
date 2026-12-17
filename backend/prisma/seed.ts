/**
 * Development-only seed script for Saarthi.
 * Uses strictly fictional mock data matching frontend/src/data/.
 *
 * DEVELOPMENT TEST CREDENTIALS (do NOT use in production):
 * - School Lead (Teacher): meena.joshi@saarthischool.example
 * - Class Teacher:         kavitha.nair@saarthischool.example
 * - Educational Volunteer: rajan.volunteer@saarthischool.example
 * - Password:              values of SEED_DEV_PASSWORD (dev only; bcrypt-hashed before storing)
 */

import bcrypt from 'bcrypt'
import {
  PrismaClient,
  PrimaryUserCategory,
  StudentGender,
  StudentEnrolmentStatus,
  DropoutReasonCategory,
  VerificationStatus,
  FollowUpPrompt,
  FollowUpOutcome,
  TeacherAttendanceStatus,
  LeaveType,
  ActivityStatus,
  StudentAttendanceStatus,
} from '@prisma/client'

const prisma = new PrismaClient()

const BCRYPT_ROUNDS = 12

function getDevSeedPassword(): string {
  const password = process.env.SEED_DEV_PASSWORD
  if (!password || password.length < 12) {
    throw new Error('SEED_DEV_PASSWORD must be set to at least 12 characters before seeding')
  }
  return password
}

function utcDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`)
}

async function main() {
  console.log('Seeding Saarthi development database with fictional mock data...')
  const devPasswordHash = await bcrypt.hash(getDevSeedPassword(), BCRYPT_ROUNDS)

  // 1. School & Governance Settings
  const school = await prisma.school.upsert({
    where: { id: 'school-saarthi-1' },
    update: {},
    create: {
      id: 'school-saarthi-1',
      name: 'Saarthi Government Upper Primary School',
      minimumStaffingHeadcount: 5,
      irregularAbsenceConsecutiveDays: 3,
      irregularAbsenceRollingDays: 5,
      irregularAbsenceRollingWindowDays: 30,
    },
  })

  // 2. Users (Teachers, School Lead, Volunteer)
  const leadUser = await prisma.user.upsert({
    where: { email: 'meena.joshi@saarthischool.example' },
    update: {},
    create: {
      schoolId: school.id,
      email: 'meena.joshi@saarthischool.example',
      passwordHash: devPasswordHash,
      name: 'Meena Joshi',
      category: PrimaryUserCategory.TEACHER,
      isAuthorisedSchoolLead: true,
    },
  })

  const teacherUser = await prisma.user.upsert({
    where: { email: 'kavitha.nair@saarthischool.example' },
    update: {},
    create: {
      schoolId: school.id,
      email: 'kavitha.nair@saarthischool.example',
      passwordHash: devPasswordHash,
      name: 'Kavitha Nair',
      category: PrimaryUserCategory.TEACHER,
      isAuthorisedSchoolLead: false,
    },
  })

  const volunteerUser = await prisma.user.upsert({
    where: { email: 'rajan.volunteer@saarthischool.example' },
    update: {},
    create: {
      schoolId: school.id,
      email: 'rajan.volunteer@saarthischool.example',
      passwordHash: devPasswordHash,
      name: 'Rajan Volunteer',
      category: PrimaryUserCategory.VOLUNTEER,
      isAuthorisedSchoolLead: false,
    },
  })

  // 3. Teacher Profiles
  const leadTeacher = await prisma.teacherProfile.upsert({
    where: { schoolId_teacherCode: { schoolId: school.id, teacherCode: 'TCH-001' } },
    update: {},
    create: {
      userId: leadUser.id,
      schoolId: school.id,
      teacherCode: 'TCH-001',
      subjects: ['Mathematics'],
      assignedClasses: ['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'],
      contactNumber: '9876600001',
    },
  })

  const kavithaTeacher = await prisma.teacherProfile.upsert({
    where: { schoolId_teacherCode: { schoolId: school.id, teacherCode: 'TCH-002' } },
    update: {},
    create: {
      userId: teacherUser.id,
      schoolId: school.id,
      teacherCode: 'TCH-002',
      subjects: ['Science'],
      assignedClasses: ['8-A', '8-B', '9-A'],
      contactNumber: '9876600002',
    },
  })

  // 4. Sample Fictional Students
  const s1 = await prisma.student.upsert({
    where: { schoolId_studentCode: { schoolId: school.id, studentCode: 'STU-2024-001' } },
    update: {},
    create: {
      schoolId: school.id,
      studentCode: 'STU-2024-001',
      name: 'Aarav Sharma',
      className: '8',
      section: 'A',
      gender: StudentGender.M,
      dob: utcDate('2011-04-12'),
      guardianName: 'Ramesh Sharma',
      contactNumber: '9876500001',
      enrolmentStatus: StudentEnrolmentStatus.ENROLLED,
    },
  })

  const s4 = await prisma.student.upsert({
    where: { schoolId_studentCode: { schoolId: school.id, studentCode: 'STU-2024-004' } },
    update: {},
    create: {
      schoolId: school.id,
      studentCode: 'STU-2024-004',
      name: 'Anjali Singh',
      className: '9',
      section: 'A',
      gender: StudentGender.F,
      dob: utcDate('2010-09-23'),
      guardianName: 'Deepak Singh',
      contactNumber: '9876500004',
      enrolmentStatus: StudentEnrolmentStatus.DROPPED_OUT,
    },
  })

  // 5. Sample Student Attendance + Audit
  const att = await prisma.studentAttendanceEntry.upsert({
    where: { studentId_date: { studentId: s1.id, date: utcDate('2024-11-22') } },
    update: {},
    create: {
      schoolId: school.id,
      studentId: s1.id,
      date: utcDate('2024-11-22'),
      status: StudentAttendanceStatus.PRESENT,
      recordedById: teacherUser.id,
    },
  })

  await prisma.studentAttendanceAuditEntry.upsert({
    where: { id: 'seed-att-audit-1' },
    update: {},
    create: {
      id: 'seed-att-audit-1',
      attendanceEntryId: att.id,
      previousStatus: null,
      updatedStatus: StudentAttendanceStatus.PRESENT,
      changedById: teacherUser.id,
      isSameDayEdit: true,
      isLeadApproved: false,
      notes: 'Initial seeded attendance entry',
    },
  })

  // 6. Sample Dropout + Reason Audit + Follow-Up
  const dropout = await prisma.dropoutRecord.upsert({
    where: { id: 'seed-dropout-1' },
    update: {},
    create: {
      id: 'seed-dropout-1',
      schoolId: school.id,
      studentId: s4.id,
      dropoutDate: utcDate('2024-10-15'),
      reasonCategory: DropoutReasonCategory.FINANCIAL_DIFFICULTIES,
      verificationStatus: VerificationStatus.VERIFIED,
      recordedById: leadUser.id,
      notes: 'Father lost employment. Home visit conducted 2024-10-20.',
    },
  })

  await prisma.reasonAuditEntry.upsert({
    where: { id: 'seed-reason-audit-1' },
    update: {},
    create: {
      id: 'seed-reason-audit-1',
      dropoutRecordId: dropout.id,
      previousReason: DropoutReasonCategory.UNKNOWN,
      updatedReason: DropoutReasonCategory.FINANCIAL_DIFFICULTIES,
      previousVerification: VerificationStatus.REPORTED,
      updatedVerification: VerificationStatus.VERIFIED,
      changedById: leadUser.id,
      notes: 'Confirmed after home visit.',
    },
  })

  await prisma.followUpRecord.upsert({
    where: { id: 'seed-followup-1' },
    update: {},
    create: {
      id: 'seed-followup-1',
      schoolId: school.id,
      studentId: s4.id,
      dropoutRecordId: dropout.id,
      promptedBy: FollowUpPrompt.DROPOUT,
      date: utcDate('2024-10-22'),
      responsibleStaff: 'Ms. Kavitha Nair',
      actionTaken: 'Home visit and counselling with family',
      outcome: FollowUpOutcome.CONTACTED_REJOINING,
      notes: 'Family willing if school provides support materials.',
      createdById: teacherUser.id,
    },
  })

  // 7. Sample Teacher Attendance & Leave
  await prisma.teacherAttendanceEntry.upsert({
    where: { teacherId_date: { teacherId: leadTeacher.id, date: utcDate('2024-11-24') } },
    update: {},
    create: {
      schoolId: school.id,
      teacherId: leadTeacher.id,
      date: utcDate('2024-11-24'),
      status: TeacherAttendanceStatus.PRESENT,
      recordedById: leadUser.id,
    },
  })

  await prisma.leaveRecord.upsert({
    where: { id: 'seed-leave-1' },
    update: {},
    create: {
      id: 'seed-leave-1',
      schoolId: school.id,
      teacherId: kavithaTeacher.id,
      startDate: utcDate('2024-11-20'),
      endDate: utcDate('2024-11-21'),
      leaveType: LeaveType.CASUAL,
      reason: 'Personal family commitment',
      createdById: leadUser.id,
    },
  })

  // 8. Sample External Activity & Assignment
  const activity = await prisma.externalActivity.upsert({
    where: { id: 'seed-activity-1' },
    update: {},
    create: {
      id: 'seed-activity-1',
      schoolId: school.id,
      title: 'Weekend Reading Circle – Primary Students',
      organisingInstitution: 'Padhao India Foundation',
      purpose: 'Conduct reading and storytelling sessions for Class 6 and 7 students.',
      location: 'Saarthi Govt. Primary School – Activity Hall',
      startDate: utcDate('2024-12-07'),
      endDate: utcDate('2024-12-07'),
      status: ActivityStatus.CONFIRMED,
      submittedById: volunteerUser.id,
    },
  })

  await prisma.teacherAssignment.upsert({
    where: {
      activityId_teacherId: {
        activityId: activity.id,
        teacherId: kavithaTeacher.id,
      },
    },
    update: {},
    create: {
      schoolId: school.id,
      activityId: activity.id,
      teacherId: kavithaTeacher.id,
      confirmedById: leadUser.id,
      hasStaffingWarningOverride: false,
      hasConflictOverride: false,
    },
  })

  console.log('Saarthi development seed complete.')
}

main()
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
