// Business profile + invoice numbering.
import { db } from '@/lib/db'
import type { Business } from '@/lib/types'

export async function getBusiness(): Promise<Business | undefined> {
  const all = await db.business.toArray()
  return all[0]
}

export async function updateBusiness(patch: Partial<Business>): Promise<void> {
  const current = await getBusiness()
  if (!current) return
  await db.business.update(current.id, { ...patch, updatedAt: Date.now() })
}

// Format an invoice number from prefix + zero-padded sequence, e.g. INV-000123.
export function formatInvoiceNo(prefix: string, n: number): string {
  return `${prefix}${String(n).padStart(6, '0')}`
}

// Peek the next invoice number without consuming it (for the new-sale preview).
export async function peekNextInvoiceNo(): Promise<string> {
  const b = await getBusiness()
  if (!b) return 'INV-000001'
  return formatInvoiceNo(b.invoicePrefix, b.invoiceNextNumber)
}
