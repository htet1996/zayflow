// User management (owner + staff). Passwords are hashed via Web Crypto.
import { db } from '@/lib/db'
import { uid } from '@/lib/id'
import { hashPassword, verifyPassword } from '@/lib/auth'
import type { Role, User } from '@/lib/types'

export async function listUsers(businessId: string): Promise<User[]> {
  return db.users.where('businessId').equals(businessId).toArray()
}

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const normalized = email.trim().toLowerCase()
  return db.users.where('email').equals(normalized).first()
}

export interface CreateUserInput {
  businessId: string
  name: string
  email: string
  phone?: string
  password: string
  role: Role
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const email = input.email.trim().toLowerCase()
  const existing = await findUserByEmail(email)
  if (existing) throw new Error('ဤအီးမေးလ်ဖြင့် အသုံးပြုသူ ရှိပြီးသားဖြစ်ပါသည်။')
  const { hash, salt } = await hashPassword(input.password)
  const user: User = {
    id: uid('usr'),
    businessId: input.businessId,
    name: input.name.trim(),
    email,
    phone: input.phone?.trim() || undefined,
    passwordHash: hash,
    passwordSalt: salt,
    role: input.role,
    active: true,
    createdAt: Date.now(),
  }
  await db.users.add(user)
  return user
}

export async function authenticate(email: string, password: string): Promise<User> {
  const user = await findUserByEmail(email)
  if (!user || !user.active) throw new Error('အီးမေးလ် သို့မဟုတ် စကားဝှက် မမှန်ကန်ပါ။')
  const ok = await verifyPassword(password, user.passwordHash, user.passwordSalt)
  if (!ok) throw new Error('အီးမေးလ် သို့မဟုတ် စကားဝှက် မမှန်ကန်ပါ။')
  return user
}

export async function setUserActive(id: string, active: boolean): Promise<void> {
  await db.users.update(id, { active })
}

export async function changePassword(id: string, newPassword: string): Promise<void> {
  const { hash, salt } = await hashPassword(newPassword)
  await db.users.update(id, { passwordHash: hash, passwordSalt: salt })
}

export async function deleteUser(id: string): Promise<void> {
  await db.users.delete(id)
}
