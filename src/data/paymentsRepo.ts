// Debt payments (settlements) recorded against a customer.
import { db } from '@/lib/db'
import { uid, roundMoney } from '@/lib/id'
import type { Payment, PaymentMethod } from '@/lib/types'

export interface AddPaymentInput {
  businessId: string
  customerId: string
  saleId?: string
  amount: number
  method: PaymentMethod
  note?: string
  createdBy: string
}

export async function addPayment(input: AddPaymentInput): Promise<Payment> {
  const payment: Payment = {
    id: uid('pay'),
    businessId: input.businessId,
    customerId: input.customerId,
    saleId: input.saleId,
    amount: roundMoney(input.amount),
    method: input.method,
    note: input.note?.trim() || undefined,
    createdAt: Date.now(),
    createdBy: input.createdBy,
  }
  await db.payments.add(payment)
  return payment
}

export async function listPaymentsByCustomer(customerId: string): Promise<Payment[]> {
  const rows = await db.payments.where('customerId').equals(customerId).toArray()
  return rows.sort((a, b) => b.createdAt - a.createdAt)
}

export async function deletePayment(id: string): Promise<void> {
  await db.payments.delete(id)
}
