import { z } from 'zod'

export const roleSchema = z.enum(['admin', 'viewer'])
export type Role = z.infer<typeof roleSchema>

export const userSchema = z.object({ id: z.string(), email: z.email(), role: roleSchema })
export type User = z.infer<typeof userSchema>

export const loginInputSchema = z.object({
  email: z.email('Enter an email like name@company.com'),
  password: z.string().min(1, 'Enter your password'),
})
export type LoginInput = z.infer<typeof loginInputSchema>

/** Public demo accounts, shown on the sign-in page and created by the seed. */
export const DEMO_ACCOUNTS: Record<Role, LoginInput> = {
  admin: { email: 'admin@adledger.demo', password: 'demo-admin' },
  viewer: { email: 'viewer@adledger.demo', password: 'demo-viewer' },
}
