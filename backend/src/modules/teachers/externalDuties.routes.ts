import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { requireSchoolLead } from '../../middleware/authorize.js'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import {
  assignTeachersToActivity,
  cancelExternalDuty,
  createExternalDuty,
  getExternalDuty,
  getExternalDutyCalendar,
  listExternalDuties,
  publishExternalDuty,
  updateAssignment,
  updateExternalDuty,
} from './externalDuties.service.js'
import {
  activityCalendarQuerySchema,
  assignTeachersSchema,
  assignmentParamsSchema,
  createExternalDutySchema,
  externalDutyParamsSchema,
  listExternalDutiesQuerySchema,
  updateAssignmentSchema,
  updateExternalDutySchema,
} from './teacher.schemas.js'
import type {
  ActivityCalendarQuery,
  AssignTeachersInput,
  CreateExternalDutyInput,
  ListExternalDutiesQuery,
  UpdateAssignmentInput,
  UpdateExternalDutyInput,
} from './teacher.schemas.js'

export const externalDutiesRouter = Router()

externalDutiesRouter.use(authenticate)

externalDutiesRouter.get(
  '/',
  validateQuery(listExternalDutiesQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ListExternalDutiesQuery
    const result = await listExternalDuties(req.authUser!, query)
    res.status(200).json(result)
  }),
)

externalDutiesRouter.get(
  '/calendar',
  validateQuery(activityCalendarQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ActivityCalendarQuery
    const result = await getExternalDutyCalendar(req.authUser!, query)
    res.status(200).json(result)
  }),
)

externalDutiesRouter.post(
  '/',
  validateBody(createExternalDutySchema),
  asyncRoute(async (req, res) => {
    const input = req.body as CreateExternalDutyInput
    const activity = await createExternalDuty(req.authUser!, input)
    res.status(201).json({ activity })
  }),
)

externalDutiesRouter.get(
  '/:activityId',
  validateParams(externalDutyParamsSchema),
  asyncRoute(async (req, res) => {
    const { activityId } = res.locals.validatedParams as { activityId: string }
    const activity = await getExternalDuty(req.authUser!, activityId)
    res.status(200).json({ activity })
  }),
)

externalDutiesRouter.patch(
  '/:activityId',
  validateParams(externalDutyParamsSchema),
  validateBody(updateExternalDutySchema),
  asyncRoute(async (req, res) => {
    const { activityId } = res.locals.validatedParams as { activityId: string }
    const input = req.body as UpdateExternalDutyInput
    const activity = await updateExternalDuty(req.authUser!, activityId, input)
    res.status(200).json({ activity })
  }),
)

externalDutiesRouter.post(
  '/:activityId/publish',
  validateParams(externalDutyParamsSchema),
  requireSchoolLead,
  asyncRoute(async (req, res) => {
    const { activityId } = res.locals.validatedParams as { activityId: string }
    const activity = await publishExternalDuty(req.authUser!, activityId)
    res.status(200).json({ activity })
  }),
)

externalDutiesRouter.post(
  '/:activityId/cancel',
  validateParams(externalDutyParamsSchema),
  requireSchoolLead,
  asyncRoute(async (req, res) => {
    const { activityId } = res.locals.validatedParams as { activityId: string }
    const activity = await cancelExternalDuty(req.authUser!, activityId)
    res.status(200).json({ activity })
  }),
)

externalDutiesRouter.post(
  '/:activityId/assignments',
  validateParams(externalDutyParamsSchema),
  requireSchoolLead,
  validateBody(assignTeachersSchema),
  asyncRoute(async (req, res) => {
    const { activityId } = res.locals.validatedParams as { activityId: string }
    const input = req.body as AssignTeachersInput
    const result = await assignTeachersToActivity(req.authUser!, activityId, input)
    res.status(201).json(result)
  }),
)

externalDutiesRouter.get(
  '/:activityId/assignments',
  validateParams(externalDutyParamsSchema),
  asyncRoute(async (req, res) => {
    const { activityId } = res.locals.validatedParams as { activityId: string }
    const activity = await getExternalDuty(req.authUser!, activityId)
    res.status(200).json({
      activityId: activity.id,
      assignments: activity.assignments,
    })
  }),
)

externalDutiesRouter.patch(
  '/:activityId/assignments/:assignmentId',
  validateParams(assignmentParamsSchema),
  validateBody(updateAssignmentSchema),
  asyncRoute(async (req, res) => {
    const { activityId, assignmentId } = res.locals.validatedParams as {
      activityId: string
      assignmentId: string
    }
    const input = req.body as UpdateAssignmentInput
    const assignment = await updateAssignment(
      req.authUser!,
      activityId,
      assignmentId,
      input,
    )
    res.status(200).json({ assignment })
  }),
)
