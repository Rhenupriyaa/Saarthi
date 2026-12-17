import { z } from 'zod'

export const loginBodySchema = z
  .object({
    email: z.string().trim().email('A valid email address is required').max(254),
    password: z.string().min(1, 'Password is required').max(200),
  })
  .strict()

export type LoginBody = z.infer<typeof loginBodySchema>
