/** Which database rule a failed write broke, if any. Drizzle keeps the D1 error in `cause`. */
export function brokenConstraint(error: unknown): 'unique' | 'foreign key' | null {
  const text = error instanceof Error ? `${error.message} ${String(error.cause)}` : ''
  if (text.includes('UNIQUE constraint failed')) return 'unique'
  if (text.includes('FOREIGN KEY constraint failed')) return 'foreign key'
  return null
}
