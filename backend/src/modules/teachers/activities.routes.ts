import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { blockVolunteers } from '../../middleware/authorize.js'
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import {
  createActivityReport,
  getActivityReport,
  getActivityReportsCalendar,
  listActivityReports,
  reviewActivityReport,
  updateActivityReport,
} from './activities.service.js'
import {
  activityReportCalendarQuerySchema,
  activityReportParamsSchema,
  createActivityReportSchema,
  listActivityReportsQuerySchema,
  reviewActivityReportSchema,
  updateActivityReportSchema,
} from './teacher.schemas.js'
import type {
  ActivityReportCalendarQuery,
  CreateActivityReportInput,
  ListActivityReportsQuery,
  ReviewActivityReportInput,
  UpdateActivityReportInput,
} from './teacher.schemas.js'

export const activitiesRouter = Router()

activitiesRouter.use(authenticate)

activitiesRouter.get(
  '/',
  validateQuery(listActivityReportsQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ListActivityReportsQuery
    const result = await listActivityReports(req.authUser!, query)
    res.status(200).json(result)
  }),
)

activitiesRouter.get(
  '/calendar',
  validateQuery(activityReportCalendarQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as ActivityReportCalendarQuery
    const result = await getActivityReportsCalendar(req.authUser!, query)
    res.status(200).json(result)
  }),
)

activitiesRouter.post(
  '/',
  validateBody(createActivityReportSchema),
  asyncRoute(async (req, res) => {
    const input = req.body as CreateActivityReportInput
    const report = await createActivityReport(req.authUser!, input)
    res.status(201).json({ report })
  }),
)

activitiesRouter.get(
  '/:reportId',
  validateParams(activityReportParamsSchema),
  asyncRoute(async (req, res) => {
    const { reportId } = res.locals.validatedParams as { reportId: string }
    const report = await getActivityReport(req.authUser!, reportId)
    res.status(200).json({ report })
  }),
)

activitiesRouter.patch(
  '/:reportId',
  validateParams(activityReportParamsSchema),
  validateBody(updateActivityReportSchema),
  asyncRoute(async (req, res) => {
    const { reportId } = res.locals.validatedParams as { reportId: string }
    const input = req.body as UpdateActivityReportInput
    const report = await updateActivityReport(req.authUser!, reportId, input)
    res.status(200).json({ report })
  }),
)

const reviewHandler = asyncRoute(async (req, res) => {
  const { reportId } = res.locals.validatedParams as { reportId: string }
  const input = req.body as ReviewActivityReportInput
  const report = await reviewActivityReport(req.authUser!, reportId, input)
  res.status(200).json({ report })
})

activitiesRouter.post(
  '/:reportId/review',
  validateParams(activityReportParamsSchema),
  blockVolunteers,
  validateBody(reviewActivityReportSchema),
  reviewHandler,
)

activitiesRouter.patch(
  '/:reportId/review',
  validateParams(activityReportParamsSchema),
  blockVolunteers,
  validateBody(reviewActivityReportSchema),
  reviewHandler,
)
