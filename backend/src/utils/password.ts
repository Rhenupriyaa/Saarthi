import bcrypt from 'bcrypt'

export const BCRYPT_ROUNDS = 12

export const DUMMY_PASSWORD_HASH =
  '$2b$12$eT.BNdDjif5pQZbQLRufD.4HtrlACGXWvrQs9a/BFXsH2FcRFyjIm'

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash)
  } catch {
    // Invalid or placeholder hashes must never authenticate a user.
    return false
  }
}
