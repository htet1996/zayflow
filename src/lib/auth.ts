// Local password hashing using the Web Crypto API (PBKDF2-SHA256).
// This keeps credentials safe at rest in IndexedDB for the offline-first MVP.
// When a real backend is added, swap these for server-side auth — the rest of
// the app only depends on the auth store, not these functions.

const ITERATIONS = 120_000
const KEY_LEN = 32 // bytes

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function randomSaltHex(): string {
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  return Array.from(salt)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16)
  return out
}

async function derive(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex) as BufferSource,
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    KEY_LEN * 8,
  )
  return toHex(bits)
}

export interface HashedPassword {
  hash: string
  salt: string
}

export async function hashPassword(password: string): Promise<HashedPassword> {
  const salt = randomSaltHex()
  const hash = await derive(password, salt)
  return { hash, salt }
}

export async function verifyPassword(
  password: string,
  hash: string,
  salt: string,
): Promise<boolean> {
  const candidate = await derive(password, salt)
  // constant-time-ish comparison
  if (candidate.length !== hash.length) return false
  let diff = 0
  for (let i = 0; i < candidate.length; i++) diff |= candidate.charCodeAt(i) ^ hash.charCodeAt(i)
  return diff === 0
}
