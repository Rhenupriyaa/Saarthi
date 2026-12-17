import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { requireSchoolLead } from '../../middleware/authorize.js'
import { validateBody, validateQuery } from '../../middleware/validate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import {
  getSchoolSettings,
  listSchoolSettingsAudits,
  updateSchoolSettings,
} from './settings.service.js'
import {
  settingsAuditsQuerySchema,
  settingsQuerySchema,
  updateSchoolSettingsSchema,
} from './settings.schemas.js'
import type {
  SettingsAuditsQuery,
  SettingsQuery,
  UpdateSchoolSettingsInput,
} from './settings.schemas.js'

export const settingsRouter = Router()

settingsRouter.use(authenticate, requireSchoolLead)

settingsRouter.get(
  '/',
  validateQuery(settingsQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as SettingsQuery
    const result = await getSchoolSettings(req.authUser!, query)
    res.status(200).json(result)
  }),
)

settingsRouter.get(
  '/audits',
  validateQuery(settingsAuditsQuerySchema),
  asyncRoute(async (req, res) => {
    const query = res.locals.validatedQuery as SettingsAuditsQuery
    const result = await listSchoolSettingsAudits(req.authUser!, query)
    res.status(200).json(result)
  }),
)

const updateSettingsHandler = asyncRoute(async (req, res) => {
  const input = req.body as UpdateSchoolSettingsInput
  const result = await updateSchoolSettings(req.authUser!, input)
  res.status(200).json(result)
})

settingsRouter.put(
  '/',
  validateBody(updateSchoolSettingsSchema),
  updateSettingsHandler,
)

settingsRouter.patch(
  '/',
  validateBody(updateSchoolSettingsSchema),
  updateSettingsHandler,
)
