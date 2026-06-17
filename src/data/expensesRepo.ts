// Expense CRUD.
import { db } from '@/lib/db'
import { uid, roundMoney } from '@/lib/id'
import type { Expense, PaymentMethod } from '@/lib/types'

export interface ExpenseInput {
  category: string
  amount: number
  note?: string
  method: PaymentMethod
  date: number
}

export async function listExpenses(businessId: string): Promise<Expense[]> {
  const rows = await db.expenses.where('businessId').equals(businessId).toArray()
  return rows.sort((a, b) => b.date - a.date)
}

export async function createExpense(
  businessId: string,
  createdBy: string,
  input: ExpenseInput,
): Promise<Expense> {
  const expense: Expense = {
    id: uid('exp'),
    businessId,
    category: input.category.trim(),
    amount: roundMoney(input.amount),
    note: input.note?.trim() || undefined,
    method: input.method,
    date: input.date,
    createdAt: Date.now(),
    createdBy,
  }
  await db.expenses.add(expense)
  return expense
}

export async function updateExpense(id: string, input: ExpenseInput): Promise<void> {
  await db.expenses.update(id, {
    category: input.category.trim(),
    amount: roundMoney(input.amount),
    note: input.note?.trim() || undefined,
    method: input.method,
    date: input.date,
  })
}

export async function deleteExpense(id: string): Promise<void> {
  await db.expenses.delete(id)
}

// Common expense categories shown as quick-pick chips (Burmese).
export const EXPENSE_CATEGORIES = [
  'ကုန်ပစ္စည်းဝယ်ယူ',
  'လစာ',
  'ဆိုင်ခန်းခ',
  'မီတာခ',
  'သယ်ယူပို့ဆောင်',
  'ဖုန်း/အင်တာနက်',
  'ထုပ်ပိုးခ',
  'ပြုပြင်ထိန်းသိမ်း',
  'အခွန်',
  'အခြား',
]
