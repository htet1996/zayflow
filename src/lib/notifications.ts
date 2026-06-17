// Web Notification API helpers for ZayFlow.
// Requests permission, sends local notifications, and checks reminders.
import { db } from './db'
import { overdueDebts } from '../data/debtRepo'
import { isLowStock } from '../data/productsRepo'

// Check if browser supports notifications
export function supportsNotifications(): boolean {
  return 'Notification' in window
}

// Check current permission state
export type NotificationPermission = 'granted' | 'denied' | 'default'

export function getPermission(): NotificationPermission {
  if (!supportsNotifications()) return 'denied'
  return Notification.permission
}

// Request notification permission — returns true if granted
export async function requestNotificationPermission(): Promise<boolean> {
  if (!supportsNotifications()) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false

  const result = await Notification.requestPermission()
  return result === 'granted'
}

// Send a local notification (no push server needed for offline-first)
export function sendNotification(title: string, options?: NotificationOptions): void {
  if (!supportsNotifications()) return
  if (Notification.permission !== 'granted') return
  try {
    const n = new Notification(title, {
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      // vibrate and silent omitted for TS compatibility
      ...options,
    })
    // Close after 8 seconds unless user interacts
    setTimeout(() => n.close(), 8000)
  } catch {
    // Silently fail — notifications are best-effort
  }
}

// ---- Reminder checks ----

export interface ReminderAlert {
  type: 'debt' | 'lowstock'
  title: string
  body: string
  tag: string // dedup key
}

// Check overdue debts and low-stock items, return alerts
export async function checkReminders(): Promise<ReminderAlert[]> {
  const alerts: ReminderAlert[] = []

  try {
    // Overdue debts
    const sales = await db.sales.toArray()
    const overdue = overdueDebts(sales)
    for (const { sale, owed, overdueDays } of overdue.slice(0, 5)) {
      alerts.push({
        type: 'debt',
        title: 'အကြွေးကျော်လွန်နေပါသည်',
        body: `${sale.customerName ?? sale.invoiceNo} — ${overdueDays} ရက်ကျော်လွန်၊ ${owed.toLocaleString()} Ks`,
        tag: `debt-${sale.id}`,
      })
    }

    // Low stock items
    const products = await db.products.toArray()
    for (const p of products.filter(isLowStock).slice(0, 5)) {
      alerts.push({
        type: 'lowstock',
        title: 'ကုန်နီးနေပါသည်',
        body: `${p.name} — လက်ကျန် ${p.stockQty} ${p.unit}`,
        tag: `stock-${p.id}`,
      })
    }
  } catch {
    // DB might not be ready
  }

  return alerts
}

// Send all pending reminders as notifications (deduped by tag)
export async function sendReminderNotifications(): Promise<number> {
  const alerts = await checkReminders()
  const existing = new Set<string>()
  let count = 0

  for (const a of alerts) {
    if (existing.has(a.tag)) continue
    existing.add(a.tag)
    sendNotification(a.title, {
      body: a.body,
      tag: a.tag,
      requireInteraction: true,
    })
    count++
  }

  return count
}

// Schedule periodic reminder checks (returns cleanup function).
// Run once on app boot when notifications are permitted.
export function startReminderChecker(intervalMs = 5 * 60 * 1000): () => void {
  // First check after a short delay
  const initialTimer = setTimeout(() => {
    sendReminderNotifications()
  }, 10_000)

  const interval = setInterval(() => {
    sendReminderNotifications()
  }, intervalMs)

  return () => {
    clearTimeout(initialTimer)
    clearInterval(interval)
  }
}
