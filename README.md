# ZayFlow

> မြန်မာ့လုပ်ငန်းငယ်များအတွက် အရောင်း၊ အကြွေး၊ ကုန်ပစ္စည်းနှင့် အသုံးစရိတ် စီမံခန့်ခွဲမှု — **offline-first PWA**.

ZayFlow is a mobile-first, Burmese-first SaaS web app + installable PWA built for Myanmar
small businesses (retail shops, mini-marts, wholesalers, distributors, small service
businesses). It works **fully offline** on low-end Android phones and syncs nothing to a
server in the MVP — all data lives locally in the browser (IndexedDB).

---

## ✨ Features (MVP — Phase 1 complete)

| Area | What it does |
|------|--------------|
| **Authentication** | Email/password login, sign-up (new business), demo login. Owner/staff roles. Passwords hashed with PBKDF2 (Web Crypto). |
| **Dashboard** | Today's sales, outstanding debt, today's expenses, net cash, low-stock alert, quick actions, recent activity feed. |
| **Sales / Invoice** | Fast cart-style new sale, product picker + ad-hoc items, per-sale discount, cash/credit/QR payment, auto invoice number, printable + shareable invoice, sale history with search. |
| **Customer Credit / Debt Book** | Customer list with balances, debt timeline per customer, partial payments, due dates, overdue badges, one-tap call. |
| **Inventory / Stock** | Product CRUD, categories/units, cost & sell price, stock-in/out adjustments, low-stock threshold, full stock movement history, stock value. |
| **Expenses** | Quick expense entry with category chips, payment method, date, notes, daily grouping, today/month totals. |
| **Reports** | Today/week/month sales, profit estimate, sales-vs-expenses bar chart, top products, debt aging buckets, expenses by category, **CSV export**. |
| **Reminders** | Overdue debts + low-stock items in one place, with call/navigate shortcuts. |
| **Settings** | Business profile, language (မြန်မာ/English), currency symbol, Burmese digits toggle, invoice prefix, user management, JSON backup export/import, reset-to-demo. |
| **PWA / Offline** | Installable, service-worker precache, offline banner, online/offline status, install prompt, update prompt. |

All screens have **loading, empty, and error states** and friendly Burmese microcopy.

---

## 🛠 Tech Stack

- **Vite + React 18 + TypeScript** (strict)
- **Tailwind CSS** — mobile-first design system, large touch targets
- **Dexie (IndexedDB)** — offline-first local database
- **dexie-react-hooks** — reactive live queries (UI updates instantly after writes)
- **Zustand** — lightweight state (auth, UI prefs, toasts)
- **React Router v6**
- **vite-plugin-pwa (Workbox)** — service worker + manifest
- **date-fns** — date helpers
- **Vitest** — unit tests for money/debt/reports logic

No backend required. The data layer is structured so a future API/sync engine can be added
without rewriting the UI.

---

## 🚀 Getting started

```bash
# 1. Install dependencies
npm install

# 2. (optional) Regenerate PWA icons — already committed under public/icons
npm run gen:icons

# 3. Start the dev server
npm run dev
# → open the printed http://localhost:5173

# 4. Production build + preview
npm run build
npm run preview

# 5. Run tests
npm test
```

### Try it instantly

On the login screen tap **“Demo ဖြင့် စမ်းကြည့်မည်”** (Try the demo) to seed a realistic
Myanmar mini-mart (products, customers, 2 weeks of sales, debts, expenses) and log in as the
owner.

Demo credentials (also created by the demo button):

| Role | Email | Password |
|------|-------|----------|
| Owner | `owner@zayflow.app` | `demo1234` |
| Staff | `staff@zayflow.app` | `demo1234` |

> ⚠️ The demo button **resets** the local database and re-seeds it.

---

## 📂 Project structure

```
src/
  lib/            # framework-agnostic core
    types.ts      # domain model (Business, User, Customer, Product, Sale, …)
    db.ts         # Dexie schema + backup export/import
    auth.ts       # PBKDF2 password hashing (Web Crypto)
    money.ts      # currency formatting + parsing (MMK, Burmese digits)
    date.ts       # Burmese-aware date/time formatting + ranges
    seed.ts       # demo data + fresh-business creation
    file.ts       # CSV/file download helpers
  data/           # repositories (one per entity) + pure report/debt calculators
  store/          # zustand stores (auth, ui prefs, toasts)
  i18n/           # bilingual strings (my primary, en fallback) + hooks
  hooks/          # useData (live queries), useOnlineStatus
  components/
    ui/           # design system (Button, Card, Field, Sheet, Badge, icons, …)
    layout/       # AppBar, BottomNav, AppLayout, PageHeader, OfflineBanner, PwaPrompts
  pages/          # one file per screen
scripts/
  gen-icons.mjs   # dependency-free PNG icon generator
```

---

## 🧱 Data model

All entities are scoped by `businessId` (ready for multi-business / multi-branch later).

`Business · User · Customer · Product · Sale (+ SaleItem) · Payment · Expense ·
StockMovement · Reminder`

- **Debt balances** are *derived* (credit sales − payments) per customer, not stored — so
  they can never drift out of sync.
- **Stock** decrements automatically on sale and restores on sale delete; every change
  writes a `StockMovement` for a full audit trail.
- **Profit** uses cost prices captured at sale time, so historical reports stay accurate
  even if a product's cost changes later.

---

## 🌐 PWA / Offline behaviour

- Installable on Android/desktop (manifest + icons).
- The app shell + assets are precached, so core screens open with no connection.
- All reads/writes hit IndexedDB locally — there is **no network dependency** for any feature.
- A banner + status pill clearly show online/offline state.
- Update + install prompts appear when relevant.

---

## ✅ Assumptions

- MVP is **single-device, local-only** (no server sync yet). Backup/restore is via JSON
  export/import in Settings.
- Currency defaults to **MMK** with no minor units (whole-kyat amounts), matching everyday
  shop use. Currency symbol is configurable.
- "Profit" is a **gross** estimate (revenue − cost of goods sold); it does not subtract
  operating expenses.
- Authentication is local; password hashing protects data at rest but this is not a
  substitute for server-side auth in a multi-device deployment.

## 🔭 Remaining gaps / next steps

**Phase 2:** scheduled debt reminders (push notifications), real multi-device sync engine,
QR payment reference capture, richer invoice templates, PDF export.

**Phase 3:** payroll-lite, multi-branch, branch-scoped permissions, advanced analytics,
supplier management / purchase orders, barcode scanning.

---

## 📜 License

Proprietary — ZayFlow. All rights reserved.
