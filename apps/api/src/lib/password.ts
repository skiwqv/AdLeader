/** PBKDF2 from Web Crypto, stored as `iterations.salt.hash`. 100,000 is the most Workers allow. */
const ITERATIONS = 100_000
const HASH_BITS = 256

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0))

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const secret = new TextEncoder().encode(password)
  const key = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    HASH_BITS,
  )
  return new Uint8Array(bits)
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(password, salt, ITERATIONS)
  return [ITERATIONS, toBase64(salt), toBase64(hash)].join('.')
}

/** Without a stored hash it does the same work and answers `false`. */
export async function verifyPassword(password: string, stored?: string): Promise<boolean> {
  const [iterations = ITERATIONS, salt = '', hash = ''] = stored?.split('.') ?? []
  const actual = await derive(password, fromBase64(salt), Number(iterations))
  const expected = fromBase64(hash)
  // compares every byte, whatever the first difference is
  const difference = actual.reduce((sum, byte, i) => sum | (byte ^ (expected[i] ?? 0)), 0)
  return expected.length === actual.length && difference === 0
}
