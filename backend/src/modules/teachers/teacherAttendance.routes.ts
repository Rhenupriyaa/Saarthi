import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { blockVolunteers, requireSchoolLead } from '../../middleware/authorize.js'
import { validateQuery } from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import { getSchoolTeacherAttendance } from './teacherAttendance.service.js'
import {
  schoolTeacherAttendanceQuerySchema,
} from './teacher.schemas.js'
import type { SchoolTeacherAttendanceQuery } from './teacher.schemas.js'

export const teacherAttendanceRouter = Router()

teacherAttendanceRouter.use(authenticate, blockVolunteers, requireSchoolLead)

const schoolRosterHandler = asyncRoute(async (req, res) => {
  const query = res.locals.validatedQuery as SchoolTeacherAttendanceQuery
  const result = await getSchoolTeacherAttendance(req.authUser!, query)
  res.status(200).json(result)
})

teacherAttendanceRouter.get(
  '/',
  validateQuery(schoolTeacherAttendanceQuerySchema),
  schoolRosterHandler,
)

teacherAttendanceRouter.get(
  '/roster',
  validateQuery(schoolTeacherAttendanceQuerySchema),
  schoolRosterHandler,
)
