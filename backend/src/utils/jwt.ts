import jwt, { type SignOptions } from 'jsonwebtoken'
import { env } from '../config/env.js'

const JWT_ALGORITHM = 'HS256' as const
const JWT_ISSUER = 'saarthi-backend'
const JWT_AUDIENCE = 'saarthi-web'

export function signAccessToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    subject: userId,
  })
}

export function verifyAccessToken(token: string): string {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  })

  if (typeof payload === 'string' || typeof payload.sub !== 'string' || payload.sub.length === 0) {
    throw new jwt.JsonWebTokenError('Invalid token subject')
  }

  return payload.sub
}
