import type { User } from '@adledger/schemas'
import { eq } from 'drizzle-orm'
import { verifyPassword } from '../lib/password'
import type { Database } from './client'
import { users } from './schema'

/** The user, or `null` when the email or the password is wrong. */
export async function findByCredentials(
  db: Database,
  email: string,
  password: string,
): Promise<User | null> {
  const [found] = await db.select().from(users).where(eq(users.email, email.toLowerCase()))
  // checks a password even for an unknown email, so the answer time does not give it away
  const isCorrect = await verifyPassword(password, found?.passwordHash)
  return found && isCorrect ? { id: found.id, email: found.email, role: found.role } : null
}
