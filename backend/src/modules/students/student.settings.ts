import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../middleware/errorHandler.js'
import type { AlertThresholds } from './alert.utils.js'

export async function getSchoolAlertThresholds(
  schoolId: string,
  db: Prisma.TransactionClient = prisma,
): Promise<AlertThresholds> {
  const school = await db.school.findUnique({
    where: { id: schoolId },
    select: {
      irregularAbsenceConsecutiveDays: true,
      irregularAbsenceRollingDays: true,
      irregularAbsenceRollingWindowDays: true,
    },
  })

  if (!school) {
    throw new AppError('School not found', 404, 'NOT_FOUND')
  }

  return school
}
