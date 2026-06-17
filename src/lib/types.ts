// ZayFlow domain model.
// All entities are scoped by `businessId` so the schema can grow into
// multi-business / multi-branch later without a migration of intent.
// Money is stored as a plain number in the business' base currency (MMK by
// default). For MMK there are effectively no minor units in daily shop use, so
// integers are expected but the type stays `number` for flexibility.

export type ID = string

export type Role = 'owner' | 'staff'

export type Language = 'my' | 'en'

export type PaymentMethod = 'cash' | 'credit' | 'qr' | 'bank'

export type SaleStatus = 'paid' | 'partial' | 'unpaid'

export type StockMovementType = 'in' | 'out' | 'adjust' | 'sale' | 'return'

export type ReminderType = 'debt' | 'lowstock' | 'custom'

export interface Business {
  id: ID
  name: string
  phone?: string
  address?: string
  logoDataUrl?: string
  currency: string // e.g. 'MMK'
  currencySymbol: string // e.g. 'Ks'
  language: Language
  invoicePrefix: string // e.g. 'INV-'
  invoiceNextNumber: number
  createdAt: number
  updatedAt: number
}

export interface User {
  id: ID
  businessId: ID
  name: string
  email: string
  phone?: string
  passwordHash: string // PBKDF2 derived, never plaintext
  passwordSalt: string
  role: Role
  active: boolean
  createdAt: number
}

export interface Customer {
  id: ID
  businessId: ID
  name: string
  phone?: string
  address?: string
  note?: string
  createdAt: number
  updatedAt: number
}

export interface Product {
  id: ID
  businessId: ID
  name: string
  sku?: string
  category?: string
  unit: string // e.g. 'ခု', 'ထုပ်', 'kg'
  costPrice: number
  sellPrice: number
  stockQty: number
  lowStockThreshold: number
  active: boolean
  createdAt: number
  updatedAt: number
}

export interface SaleItem {
  productId?: ID // optional: allows ad-hoc line items not in inventory
  name: string
  qty: number
  unitPrice: number
  costPrice: number // captured at sale time for profit reporting
  discount: number // per-line discount (absolute, applied to the line total)
  lineTotal: number // qty * unitPrice - discount
}

export interface Sale {
  id: ID
  businessId: ID
  invoiceNo: string
  customerId?: ID
  customerName?: string
  items: SaleItem[]
  subtotal: number // sum of line totals before sale-level discount
  discount: number // sale-level discount (absolute)
  total: number // subtotal - discount
  paid: number // amount paid at time of sale
  paymentMethod: PaymentMethod
  status: SaleStatus
  dueDate?: number // for credit sales: when the balance is expected
  note?: string
  createdAt: number
  createdBy: ID
}

// Payments recorded against a customer's debt (settlements after the sale).
// Balance is computed at the customer level; `saleId` is reference only.
export interface Payment {
  id: ID
  businessId: ID
  customerId: ID
  saleId?: ID
  amount: number
  method: PaymentMethod
  note?: string
  createdAt: number
  createdBy: ID
}

export interface Expense {
  id: ID
  businessId: ID
  category: string
  amount: number
  note?: string
  method: PaymentMethod
  date: number // the expense date (may differ from createdAt)
  createdAt: number
  createdBy: ID
}

export interface StockMovement {
  id: ID
  businessId: ID
  productId: ID
  productName: string
  type: StockMovementType
  qty: number // positive in, negative out
  unitCost?: number
  note?: string
  refType?: 'sale' | 'manual'
  refId?: ID
  createdAt: number
  createdBy: ID
}

export interface Reminder {
  id: ID
  businessId: ID
  type: ReminderType
  title: string
  message?: string
  dueDate: number
  relatedId?: ID // customerId / productId / saleId
  done: boolean
  createdAt: number
}

// Lightweight derived "activity" item used by the dashboard recent feed.
export interface ActivityItem {
  id: string
  kind: 'sale' | 'payment' | 'expense' | 'stock'
  title: string
  subtitle?: string
  amount?: number
  amountTone?: 'in' | 'out' | 'neutral'
  at: number
}
