import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { asyncRoute } from '../../utils/asyncRoute.js'
import { getOverview } from './overview.service.js'

export const overviewRouter = Router()

overviewRouter.use(authenticate)

overviewRouter.get(
  '/',
  asyncRoute(async (req, res) => {
    const result = await getOverview(req.authUser!)
    res.status(200).json(result)
  }),
)
