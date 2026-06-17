// IndexedDB layer (Dexie). This is the offline-first source of truth.
// Every write happens locally first; a future sync engine can replay these
// tables to a server. Indexes are chosen for the queries the app actually runs
// (by business, by date, by customer/product).
import Dexie, { type Table } from 'dexie'
import type {
  Business,
  User,
  Customer,
  Product,
  Sale,
  Payment,
  Expense,
  StockMovement,
  Reminder,
} from './types'

export class ZayFlowDB extends Dexie {
  business!: Table<Business, string>
  users!: Table<User, string>
  customers!: Table<Customer, string>
  products!: Table<Product, string>
  sales!: Table<Sale, string>
  payments!: Table<Payment, string>
  expenses!: Table<Expense, string>
  stockMovements!: Table<StockMovement, string>
  reminders!: Table<Reminder, string>

  constructor() {
    super('zayflow')
    this.version(1).stores({
      business: 'id',
      users: 'id, businessId, email',
      customers: 'id, businessId, name, createdAt',
      products: 'id, businessId, name, category, createdAt, stockQty',
      sales: 'id, businessId, invoiceNo, customerId, status, paymentMethod, createdAt',
      payments: 'id, businessId, customerId, saleId, createdAt',
      expenses: 'id, businessId, category, date, createdAt',
      stockMovements: 'id, businessId, productId, type, createdAt',
      reminders: 'id, businessId, type, dueDate, done',
    })
  }
}

export const db = new ZayFlowDB()

// Wipe everything (used by Settings → reset / re-seed demo data).
export async function resetDatabase(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.business,
      db.users,
      db.customers,
      db.products,
      db.sales,
      db.payments,
      db.expenses,
      db.stockMovements,
      db.reminders,
    ],
    async () => {
      await Promise.all([
        db.business.clear(),
        db.users.clear(),
        db.customers.clear(),
        db.products.clear(),
        db.sales.clear(),
        db.payments.clear(),
        db.expenses.clear(),
        db.stockMovements.clear(),
        db.reminders.clear(),
      ])
    },
  )
}

// JSON export/import for the Settings "backup" feature.
export async function exportAll(): Promise<string> {
  const [business, users, customers, products, sales, payments, expenses, stockMovements, reminders] =
    await Promise.all([
      db.business.toArray(),
      db.users.toArray(),
      db.customers.toArray(),
      db.products.toArray(),
      db.sales.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
      db.stockMovements.toArray(),
      db.reminders.toArray(),
    ])
  return JSON.stringify(
    {
      app: 'zayflow',
      version: 1,
      exportedAt: Date.now(),
      data: { business, users, customers, products, sales, payments, expenses, stockMovements, reminders },
    },
    null,
    2,
  )
}

export async function importAll(json: string): Promise<void> {
  const parsed = JSON.parse(json)
  if (parsed?.app !== 'zayflow' || !parsed?.data) {
    throw new Error('မမှန်ကန်သော backup ဖိုင်ဖြစ်ပါသည်။')
  }
  const d = parsed.data
  await resetDatabase()
  await db.transaction(
    'rw',
    [
      db.business,
      db.users,
      db.customers,
      db.products,
      db.sales,
      db.payments,
      db.expenses,
      db.stockMovements,
      db.reminders,
    ],
    async () => {
      if (d.business?.length) await db.business.bulkAdd(d.business)
      if (d.users?.length) await db.users.bulkAdd(d.users)
      if (d.customers?.length) await db.customers.bulkAdd(d.customers)
      if (d.products?.length) await db.products.bulkAdd(d.products)
      if (d.sales?.length) await db.sales.bulkAdd(d.sales)
      if (d.payments?.length) await db.payments.bulkAdd(d.payments)
      if (d.expenses?.length) await db.expenses.bulkAdd(d.expenses)
      if (d.stockMovements?.length) await db.stockMovements.bulkAdd(d.stockMovements)
      if (d.reminders?.length) await db.reminders.bulkAdd(d.reminders)
    },
  )
}
