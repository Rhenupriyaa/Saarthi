import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { blockVolunteers, requireSchoolLead } from '../../middleware/authorize.js'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import {
  getAttendanceHistory,
  recordAttendance,
  updateAttendance,
} from './attendance.service.js'
import {
  attendanceDateParamsSchema,
  attendanceHistoryQuerySchema,
  createDropoutSchema,
  createFollowUpSchema,
  createReEnrolmentSchema,
  createStudentSchema,
  dropoutParamsSchema,
  followUpParamsSchema,
  listStudentsQuerySchema,
  recordAttendanceSchema,
  studentParamsSchema,
  updateAttendanceSchema,
  updateDropoutSchema,
  updateFollowUpSchema,
  updateStudentSchema,
} from './student.schemas.js'
import type {
  AttendanceHistoryQuery,
  CreateDropoutInput,
  CreateFollowUpInput,
  CreateReEnrolmentInput,
  CreateStudentInput,
  ListStudentsQuery,
  RecordAttendanceInput,
  UpdateAttendanceInput,
  UpdateDropoutInput,
  UpdateFollowUpInput,
  UpdateStudentInput,
} from './student.schemas.js'
import {
  createStudent,
  getStudentProfile,
  listStudents,
  updateStudent,
} from './students.service.js'
import {
  createDropout,
  createFollowUp,
  createReEnrolment,
  listStudentFollowUps,
  updateDropoutReason,
  updateFollowUp,
} from './welfare.service.js'

export const studentsRouter = Router()

studentsRouter.use(authenticate, blockVolunteers)

studentsRouter.get(
  '/',
  validateQuery(listStudentsQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ListStudentsQuery
    const result = await listStudents(req.authUser!, query)
    res.status(200).json(result)
  }),
)

studentsRouter.post(
  '/',
  validateBody(createStudentSchema),
  asyncRoute(async (req, res) => {
    const input = req.body as CreateStudentInput
    const student = await createStudent(req.authUser!, input)
    res.status(201).json({ student })
  }),
)

studentsRouter.get(
  '/:studentId/attendance',
  validateParams(studentParamsSchema),
  validateQuery(attendanceHistoryQuerySchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const query = res.locals.validatedQuery as AttendanceHistoryQuery
    const result = await getAttendanceHistory(req.authUser!, studentId, query)
    res.status(200).json(result)
  }),
)

studentsRouter.post(
  '/:studentId/attendance',
  validateParams(studentParamsSchema),
  validateBody(recordAttendanceSchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const input = req.body as RecordAttendanceInput
    const attendance = await recordAttendance(req.authUser!, studentId, input)
    res.status(201).json({ attendance })
  }),
)

const updateAttendanceHandler = asyncRoute(async (req, res) => {
  const { studentId, date } = res.locals.validatedParams as {
    studentId: string
    date: string
  }
  const input = req.body as UpdateAttendanceInput
  const attendance = await updateAttendance(req.authUser!, studentId, date, input)
  res.status(200).json({ attendance })
})

studentsRouter.patch(
  '/:studentId/attendance/:date',
  validateParams(attendanceDateParamsSchema),
  validateBody(updateAttendanceSchema),
  updateAttendanceHandler,
)

studentsRouter.put(
  '/:studentId/attendance/:date',
  validateParams(attendanceDateParamsSchema),
  validateBody(updateAttendanceSchema),
  updateAttendanceHandler,
)

studentsRouter.post(
  '/:studentId/dropouts',
  validateParams(studentParamsSchema),
  requireSchoolLead,
  validateBody(createDropoutSchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const input = req.body as CreateDropoutInput
    const dropout = await createDropout(req.authUser!, studentId, input)
    res.status(201).json({ dropout })
  }),
)

studentsRouter.patch(
  '/:studentId/dropouts/:dropoutId',
  validateParams(dropoutParamsSchema),
  requireSchoolLead,
  validateBody(updateDropoutSchema),
  asyncRoute(async (req, res) => {
    const { studentId, dropoutId } = res.locals.validatedParams as {
      studentId: string
      dropoutId: string
    }
    const input = req.body as UpdateDropoutInput
    const dropout = await updateDropoutReason(req.authUser!, studentId, dropoutId, input)
    res.status(200).json({ dropout })
  }),
)

studentsRouter.post(
  '/:studentId/re-enrolments',
  validateParams(studentParamsSchema),
  requireSchoolLead,
  validateBody(createReEnrolmentSchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const input = req.body as CreateReEnrolmentInput
    const reEnrolment = await createReEnrolment(req.authUser!, studentId, input)
    res.status(201).json({ reEnrolment })
  }),
)

studentsRouter.get(
  '/:studentId/follow-ups',
  validateParams(studentParamsSchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const result = await listStudentFollowUps(req.authUser!, studentId)
    res.status(200).json(result)
  }),
)

studentsRouter.post(
  '/:studentId/follow-ups',
  validateParams(studentParamsSchema),
  validateBody(createFollowUpSchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const input = req.body as CreateFollowUpInput
    const followUp = await createFollowUp(req.authUser!, studentId, input)
    res.status(201).json({ followUp })
  }),
)

studentsRouter.patch(
  '/:studentId/follow-ups/:followUpId',
  validateParams(followUpParamsSchema),
  validateBody(updateFollowUpSchema),
  asyncRoute(async (req, res) => {
    const { studentId, followUpId } = res.locals.validatedParams as {
      studentId: string
      followUpId: string
    }
    const input = req.body as UpdateFollowUpInput
    const followUp = await updateFollowUp(req.authUser!, studentId, followUpId, input)
    res.status(200).json({ followUp })
  }),
)

studentsRouter.get(
  '/:studentId',
  validateParams(studentParamsSchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const student = await getStudentProfile(req.authUser!, studentId)
    res.status(200).json({ student })
  }),
)

studentsRouter.patch(
  '/:studentId',
  validateParams(studentParamsSchema),
  validateBody(updateStudentSchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const input = req.body as UpdateStudentInput
    const student = await updateStudent(req.authUser!, studentId, input)
    res.status(200).json({ student })
  }),
)
