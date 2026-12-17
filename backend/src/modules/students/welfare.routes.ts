import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { blockVolunteers } from '../../middleware/authorize.js'
import { validateParams, validateQuery } from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import {
  followUpQueueQuerySchema,
  studentParamsSchema,
  welfareAlertsQuerySchema,
} from './student.schemas.js'
import type {
  FollowUpQueueQuery,
  WelfareAlertsQuery,
} from './student.schemas.js'
import { getStudentAlert, listFollowUpQueue, listWelfareAlerts } from './welfare.service.js'

export const welfareRouter = Router()

welfareRouter.use(authenticate, blockVolunteers)

welfareRouter.get(
  '/alerts',
  validateQuery(welfareAlertsQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as WelfareAlertsQuery
    const result = await listWelfareAlerts(req.authUser!, query)
    res.status(200).json(result)
  }),
)

welfareRouter.get(
  '/alerts/:studentId',
  validateParams(studentParamsSchema),
  asyncRoute(async (req, res) => {
    const { studentId } = res.locals.validatedParams as { studentId: string }
    const result = await getStudentAlert(req.authUser!, studentId)
    res.status(200).json(result)
  }),
)

welfareRouter.get(
  '/follow-ups',
  validateQuery(followUpQueueQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as FollowUpQueueQuery
    const result = await listFollowUpQueue(req.authUser!, query)
    res.status(200).json(result)
  }),
)
