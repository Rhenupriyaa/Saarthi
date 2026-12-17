import type { Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import type { PublicUser } from '../../types/auth.js'
import { signAccessToken } from '../../utils/jwt.js'
import { DUMMY_PASSWORD_HASH, verifyPassword } from '../../utils/password.js'
import { publicUserSelect, toPublicUser } from '../../utils/serializers.js'

export interface LoginResult {
  token: string
  user: PublicUser
}

export async function loginWithEmailPassword(
  email: string,
  password: string,
  db: Prisma.TransactionClient = prisma,
): Promise<LoginResult | null> {
  const user = await db.user.findFirst({
    where: {
      email: {
        equals: email,
        mode: 'insensitive',
      },
    },
    select: {
      ...publicUserSelect,
      passwordHash: true,
    },
  })

  // Always perform a bcrypt comparison to reduce timing differences for unknown emails.
  const passwordValid = await verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH)

  if (!user || !user.isActive || !passwordValid) {
    return null
  }

  return {
    token: signAccessToken(user.id),
    user: toPublicUser(user),
  }
}
