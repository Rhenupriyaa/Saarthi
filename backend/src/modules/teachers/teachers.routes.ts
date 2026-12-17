import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { blockVolunteers, requireSchoolLead } from '../../middleware/authorize.js'
import { AppError } from '../../middleware/errorHandler.js'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import { createTeacherLeave, listTeacherLeaves } from './leave.service.js'
import {
  getSchoolAvailability,
  getSchoolTeacherAttendance,
  getTeacherAvailability,
  getTeacherAttendanceHistory,
  recordTeacherAttendance,
  updateTeacherAttendance,
} from './teacherAttendance.service.js'
import {
  createTeacherSchema,
  createLeaveSchema,
  leaveHistoryQuerySchema,
  leaveParamsSchema,
  listTeachersQuerySchema,
  recordTeacherAttendanceSchema,
  schoolAvailabilityQuerySchema,
  schoolTeacherAttendanceQuerySchema,
  teacherAttendanceDateParamsSchema,
  teacherAttendanceHistoryQuerySchema,
  teacherAvailabilityQuerySchema,
  teacherParamsSchema,
  updateAssignedClassesSchema,
  updateLeadStatusSchema,
  updateTeacherAttendanceSchema,
  updateTeacherSchema,
} from './teacher.schemas.js'
import type {
  CreateLeaveInput,
  CreateTeacherInput,
  LeaveHistoryQuery,
  ListTeachersQuery,
  RecordTeacherAttendanceInput,
  SchoolAvailabilityQuery,
  SchoolTeacherAttendanceQuery,
  TeacherAttendanceHistoryQuery,
  TeacherAvailabilityQuery,
  UpdateAssignedClassesInput,
  UpdateLeadStatusInput,
  UpdateTeacherAttendanceInput,
  UpdateTeacherInput,
} from './teacher.schemas.js'
import {
  createTeacher,
  getTeacher,
  listTeachers,
  updateTeacher,
  updateTeacherAssignedClasses,
  updateTeacherLeadStatus,
} from './teachers.service.js'

export const teachersRouter = Router()

teachersRouter.use(authenticate, blockVolunteers)

teachersRouter.get(
  '/',
  validateQuery(listTeachersQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ListTeachersQuery
    const result = await listTeachers(req.authUser!, query)
    res.status(200).json(result)
  }),
)

teachersRouter.post(
  '/',
  requireSchoolLead,
  validateBody(createTeacherSchema),
  asyncRoute(async (req, res) => {
    const input = req.body as CreateTeacherInput
    const teacher = await createTeacher(req.authUser!, input)
    res.status(201).json({ teacher })
  }),
)

teachersRouter.get(
  '/availability',
  validateQuery(schoolAvailabilityQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as SchoolAvailabilityQuery
    const result = await getSchoolAvailability(req.authUser!, query)
    res.status(200).json(result)
  }),
)

teachersRouter.get(
  '/attendance',
  validateQuery(schoolTeacherAttendanceQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as SchoolTeacherAttendanceQuery
    const result = await getSchoolTeacherAttendance(req.authUser!, query)
    res.status(200).json(result)
  }),
)

teachersRouter.get(
  '/:teacherId/availability',
  validateParams(teacherParamsSchema),
  validateQuery(teacherAvailabilityQuerySchema),
  asyncRoute(async (req, res) => {
    const { teacherId } = res.locals.validatedParams as { teacherId: string }
    const query = res.locals.validatedQuery as TeacherAvailabilityQuery
    const availability = await getTeacherAvailability(req.authUser!, teacherId, query)
    res.status(200).json(availability)
  }),
)

teachersRouter.get(
  '/:teacherId/attendance',
  validateParams(teacherParamsSchema),
  validateQuery(teacherAttendanceHistoryQuerySchema),
  asyncRoute(async (req, res) => {
    const { teacherId } = res.locals.validatedParams as { teacherId: string }
    const query = res.locals.validatedQuery as TeacherAttendanceHistoryQuery
    const result = await getTeacherAttendanceHistory(req.authUser!, teacherId, query)
    res.status(200).json(result)
  }),
)

teachersRouter.post(
  '/:teacherId/attendance',
  validateParams(teacherParamsSchema),
  validateBody(recordTeacherAttendanceSchema),
  asyncRoute(async (req, res) => {
    const { teacherId } = res.locals.validatedParams as { teacherId: string }
    const input = req.body as RecordTeacherAttendanceInput
    const attendance = await recordTeacherAttendance(req.authUser!, teacherId, input)
    res.status(201).json({ attendance })
  }),
)

const updateTeacherAttendanceHandler = asyncRoute(async (req, res) => {
  const { teacherId, date } = res.locals.validatedParams as {
    teacherId: string
    date: string
  }
  const input = req.body as UpdateTeacherAttendanceInput
  const attendance = await updateTeacherAttendance(
    req.authUser!,
    teacherId,
    date,
    input,
  )
  res.status(200).json({ attendance })
})

teachersRouter.patch(
  '/:teacherId/attendance/:date',
  validateParams(teacherAttendanceDateParamsSchema),
  validateBody(updateTeacherAttendanceSchema),
  updateTeacherAttendanceHandler,
)

teachersRouter.put(
  '/:teacherId/attendance/:date',
  validateParams(teacherAttendanceDateParamsSchema),
  validateBody(updateTeacherAttendanceSchema),
  updateTeacherAttendanceHandler,
)

teachersRouter.get(
  '/:teacherId/leaves',
  validateParams(teacherParamsSchema),
  validateQuery(leaveHistoryQuerySchema),
  asyncRoute(async (req, res) => {
    const { teacherId } = res.locals.validatedParams as { teacherId: string }
    const query = res.locals.validatedQuery as LeaveHistoryQuery
    const result = await listTeacherLeaves(req.authUser!, teacherId, query)
    res.status(200).json(result)
  }),
)

teachersRouter.post(
  '/:teacherId/leaves',
  validateParams(teacherParamsSchema),
  validateBody(createLeaveSchema),
  asyncRoute(async (req, res) => {
    const { teacherId } = res.locals.validatedParams as { teacherId: string }
    const input = req.body as CreateLeaveInput
    const leave = await createTeacherLeave(req.authUser!, teacherId, input)
    res.status(201).json({ leave })
  }),
)

teachersRouter.delete(
  '/:teacherId/leaves/:leaveId',
  validateParams(leaveParamsSchema),
  requireSchoolLead,
  asyncRoute(async (_req, _res) => {
    // Leave records are an immutable audit trail; cancellation is intentionally unsupported.
    throw new AppError(
      'Leave records cannot be deleted; they are retained as part of the immutable audit trail',
      405,
      'METHOD_NOT_ALLOWED',
    )
  }),
)

const updateLeadStatusHandler = asyncRoute(async (req, res) => {
  const { teacherId } = res.locals.validatedParams as { teacherId: string }
  const input = req.body as UpdateLeadStatusInput
  const teacher = await updateTeacherLeadStatus(req.authUser!, teacherId, input)
  res.status(200).json({ teacher })
})

teachersRouter.patch(
  '/:teacherId/lead-status',
  validateParams(teacherParamsSchema),
  requireSchoolLead,
  validateBody(updateLeadStatusSchema),
  updateLeadStatusHandler,
)

teachersRouter.put(
  '/:teacherId/lead-status',
  validateParams(teacherParamsSchema),
  requireSchoolLead,
  validateBody(updateLeadStatusSchema),
  updateLeadStatusHandler,
)

const updateAssignedClassesHandler = asyncRoute(async (req, res) => {
  const { teacherId } = res.locals.validatedParams as { teacherId: string }
  const input = req.body as UpdateAssignedClassesInput
  const teacher = await updateTeacherAssignedClasses(req.authUser!, teacherId, input)
  res.status(200).json({ teacher })
})

teachersRouter.patch(
  '/:teacherId/assigned-classes',
  validateParams(teacherParamsSchema),
  requireSchoolLead,
  validateBody(updateAssignedClassesSchema),
  updateAssignedClassesHandler,
)

teachersRouter.put(
  '/:teacherId/assigned-classes',
  validateParams(teacherParamsSchema),
  requireSchoolLead,
  validateBody(updateAssignedClassesSchema),
  updateAssignedClassesHandler,
)

teachersRouter.get(
  '/:teacherId',
  validateParams(teacherParamsSchema),
  asyncRoute(async (req, res) => {
    const { teacherId } = res.locals.validatedParams as { teacherId: string }
    const teacher = await getTeacher(req.authUser!, teacherId)
    res.status(200).json({ teacher })
  }),
)

const updateTeacherHandler = asyncRoute(async (req, res) => {
  const { teacherId } = res.locals.validatedParams as { teacherId: string }
  const input = req.body as UpdateTeacherInput
  const teacher = await updateTeacher(req.authUser!, teacherId, input)
  res.status(200).json({ teacher })
})

teachersRouter.patch(
  '/:teacherId',
  validateParams(teacherParamsSchema),
  requireSchoolLead,
  validateBody(updateTeacherSchema),
  updateTeacherHandler,
)

teachersRouter.put(
  '/:teacherId',
  validateParams(teacherParamsSchema),
  requireSchoolLead,
  validateBody(updateTeacherSchema),
  updateTeacherHandler,
)
