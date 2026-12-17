import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { AppError } from '../../middleware/errorHandler.js'
import { validateBody } from '../../middleware/validate.js'
import { loginBodySchema } from './auth.schema.js'
import { loginWithEmailPassword } from './auth.service.js'

export const authRouter = Router()

authRouter.post('/login', validateBody(loginBodySchema), async (req, res, next) => {
  try {
    const { email, password } = req.body as { email: string; password: string }
    const result = await loginWithEmailPassword(email, password)

    if (!result) {
      next(new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS'))
      return
    }

    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json({
      token: result.token,
      tokenType: 'Bearer',
      user: result.user,
    })
  } catch (err) {
    next(err)
  }
})

authRouter.get('/me', authenticate, (req, res, next) => {
  const user = req.authUser
  if (!user) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'))
    return
  }

  res.setHeader('Cache-Control', 'no-store')
  res.status(200).json({ user })
})
