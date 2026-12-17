import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { blockVolunteers, requireSchoolLead } from '../../middleware/authorize.js'
import { validateBody, validateQuery } from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import {
  getStaffingForDate,
  getStaffingRange,
  getStaffingSettings,
  listStaffingAudits,
  updateStaffingSettings,
} from './staffing.service.js'
import {
  staffingQuerySchema,
  staffingRangeQuerySchema,
  updateStaffingSettingsSchema,
} from './teacher.schemas.js'
import type {
  StaffingQuery,
  StaffingRangeQuery,
  UpdateStaffingSettingsInput,
} from './teacher.schemas.js'

export const staffingRouter = Router()

staffingRouter.use(authenticate, blockVolunteers, requireSchoolLead)

staffingRouter.get(
  '/',
  validateQuery(staffingQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as StaffingQuery
    const result = await getStaffingForDate(req.authUser!, query)
    res.status(200).json(result)
  }),
)

staffingRouter.get(
  '/range',
  validateQuery(staffingRangeQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as StaffingRangeQuery
    const result = await getStaffingRange(req.authUser!, query)
    res.status(200).json(result)
  }),
)

staffingRouter.get(
  '/settings/audits',
  asyncRoute(async (req, res) => {
    const result = await listStaffingAudits(req.authUser!)
    res.status(200).json(result)
  }),
)

staffingRouter.get(
  '/settings',
  asyncRoute(async (req, res) => {
    const settings = await getStaffingSettings(req.authUser!)
    res.status(200).json({ settings })
  }),
)

const updateSettingsHandler = asyncRoute(async (req, res) => {
  const input = req.body as UpdateStaffingSettingsInput
  const result = await updateStaffingSettings(req.authUser!, input)
  res.status(200).json(result)
})

staffingRouter.put(
  '/settings',
  validateBody(updateStaffingSettingsSchema),
  updateSettingsHandler,
)

staffingRouter.patch(
  '/settings',
  validateBody(updateStaffingSettingsSchema),
  updateSettingsHandler,
)
