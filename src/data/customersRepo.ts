// Customer CRUD. Debt balances live in debtRepo (computed from sales/payments).
import { db } from '@/lib/db'
import { uid } from '@/lib/id'
import type { Customer } from '@/lib/types'

export async function listCustomers(businessId: string): Promise<Customer[]> {
  const rows = await db.customers.where('businessId').equals(businessId).toArray()
  return rows.sort((a, b) => a.name.localeCompare(b.name))
}

export async function getCustomer(id: string): Promise<Customer | undefined> {
  return db.customers.get(id)
}

export interface CustomerInput {
  name: string
  phone?: string
  address?: string
  note?: string
}

export async function createCustomer(businessId: string, input: CustomerInput): Promise<Customer> {
  const now = Date.now()
  const customer: Customer = {
    id: uid('cus'),
    businessId,
    name: input.name.trim(),
    phone: input.phone?.trim() || undefined,
    address: input.address?.trim() || undefined,
    note: input.note?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  }
  await db.customers.add(customer)
  return customer
}

export async function updateCustomer(id: string, input: CustomerInput): Promise<void> {
  await db.customers.update(id, {
    name: input.name.trim(),
    phone: input.phone?.trim() || undefined,
    address: input.address?.trim() || undefined,
    note: input.note?.trim() || undefined,
    updatedAt: Date.now(),
  })
}

export async function deleteCustomer(id: string): Promise<void> {
  await db.customers.delete(id)
}
