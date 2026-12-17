import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../lib/prisma.js'
import { toPublicUser, publicUserSelect } from '../utils/serializers.js'
import { verifyAccessToken } from '../utils/jwt.js'
import { AppError } from './errorHandler.js'

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  const match = authHeader?.match(/^Bearer\s+(\S+)$/i)

  if (!match) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'))
    return
  }

  let userId: string
  try {
    userId = verifyAccessToken(match[1])
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next(new AppError('Authentication token has expired', 401, 'TOKEN_EXPIRED'))
      return
    }
    next(new AppError('Invalid authentication token', 401, 'INVALID_TOKEN'))
    return
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    })

    if (!user || !user.isActive) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'))
      return
    }

    req.authUser = toPublicUser(user)
    next()
  } catch (err) {
    next(err)
  }
}
