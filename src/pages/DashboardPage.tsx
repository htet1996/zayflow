import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar } from '@/components/layout/AppBar'
import { Page } from '@/components/layout/Page'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardSection } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useAuthStore } from '@/store/authStore'
import { useSales, usePayments, useExpenses, useProducts } from '@/hooks/useData'
import { todayMetrics } from '@/data/reportsRepo'
import { totalOutstanding } from '@/data/debtRepo'
import { isLowStock } from '@/data/productsRepo'
import { formatRelative, formatTime } from '@/lib/date'
import type { ActivityItem } from '@/lib/types'
import {
  CoinsIcon,
  WalletIcon,
  AlertIcon,
  ArrowDownIcon,
  TrendingUpIcon,
  CartIcon,
  BoxIcon,
  ReceiptIcon,
} from '@/components/ui/icons'

function greetingKey(): string {
  const h = new Date().getHours()
  if (h < 12) return 'dashboard.greetingMorning'
  if (h < 17) return 'dashboard.greetingDay'
  return 'dashboard.greetingEvening'
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const money = useMoney()
  const user = useAuthStore((s) => s.user)

  const sales = useSales()
  const payments = usePayments()
  const expenses = useExpenses()
  const products = useProducts()

  const metrics = useMemo(() => todayMetrics(sales, payments, expenses), [sales, payments, expenses])
  const outstanding = useMemo(() => totalOutstanding(sales, payments), [sales, payments])
  const lowStock = useMemo(() => products.filter(isLowStock), [products])

  const activity = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = []
    for (const s of sales.slice(0, 20)) {
      items.push({
        id: s.id,
        kind: 'sale',
        title: `${t('sales.invoiceNo')} ${s.invoiceNo}`,
        subtitle: s.customerName ?? t('sales.walkIn'),
        amount: s.total,
        amountTone: 'in',
        at: s.createdAt,
      })
    }
    for (const p of payments.slice(0, 20)) {
      items.push({
        id: p.id,
        kind: 'payment',
        title: t('debt.payment'),
        subtitle: t('debt.recordPayment'),
        amount: p.amount,
        amountTone: 'in',
        at: p.createdAt,
      })
    }
    for (const e of expenses.slice(0, 20)) {
      items.push({
        id: e.id,
        kind: 'expense',
        title: e.category,
        subtitle: e.note,
        amount: e.amount,
        amountTone: 'out',
        at: e.date,
      })
    }
    return items.sort((a, b) => b.at - a.at).slice(0, 12)
  }, [sales, payments, expenses, t])

  const quickActions = [
    { icon: <CartIcon size={22} />, label: t('dashboard.newSale'), to: '/sales/new', tone: 'bg-brand-50 text-brand-600' },
    { icon: <ReceiptIcon size={22} />, label: t('dashboard.addExpense'), to: '/expenses?new=1', tone: 'bg-red-50 text-red-600' },
    { icon: <BoxIcon size={22} />, label: t('dashboard.addProduct'), to: '/products?new=1', tone: 'bg-blue-50 text-blue-600' },
    { icon: <WalletIcon size={22} />, label: t('dashboard.collectDebt'), to: '/debt', tone: 'bg-amber-50 text-amber-600' },
  ]

  return (
    <>
      <AppBar />
      <Page>
        <div>
          <p className="text-sm text-slate-500">{t(greetingKey())} 👋</p>
          <h1 className="text-xl font-bold text-slate-800">{user?.name}</h1>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatCard
            label={t('dashboard.todaySales')}
            value={money(metrics.salesTotal)}
            sub={`${metrics.salesCount} ${t('dashboard.salesCount')}`}
            icon={<CoinsIcon size={18} />}
            tone="brand"
            onClick={() => navigate('/sales')}
          />
          <StatCard
            label={t('dashboard.outstandingDebt')}
            value={money(outstanding)}
            icon={<WalletIcon size={18} />}
            tone="amber"
            onClick={() => navigate('/debt')}
          />
          <StatCard
            label={t('dashboard.todayExpenses')}
            value={money(metrics.expensesTotal)}
            icon={<ArrowDownIcon size={18} />}
            tone="red"
            onClick={() => navigate('/expenses')}
          />
          <StatCard
            label={t('dashboard.cashInHand')}
            value={money(metrics.cashNet)}
            icon={<TrendingUpIcon size={18} />}
            tone="green"
            onClick={() => navigate('/reports')}
          />
        </div>

        {lowStock.length > 0 && (
          <button
            onClick={() => navigate('/products')}
            className="flex w-full items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-left"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-600">
              <AlertIcon size={18} />
            </span>
            <span className="flex-1 text-sm font-medium text-amber-800">
              {t('dashboard.lowStock')}: {lowStock.length} {t('dashboard.items')}
            </span>
            <span className="text-xs text-amber-600">{t('common.viewAll')}</span>
          </button>
        )}

        <CardSection title={t('dashboard.quickActions')}>
          <div className="grid grid-cols-4 gap-2">
            {quickActions.map((a) => (
              <button
                key={a.label}
                onClick={() => navigate(a.to)}
                className="flex flex-col items-center gap-2 rounded-xl bg-white p-3 shadow-card active:scale-95 transition-transform"
              >
                <span className={`grid h-11 w-11 place-items-center rounded-xl ${a.tone}`}>{a.icon}</span>
                <span className="text-center text-[11px] font-medium leading-tight text-slate-600">{a.label}</span>
              </button>
            ))}
          </div>
        </CardSection>

        <CardSection title={t('dashboard.recentActivity')}>
          {activity.length === 0 ? (
            <Card>
              <EmptyState
                icon={<TrendingUpIcon size={28} />}
                title={t('dashboard.noActivity')}
                action={
                  <button
                    onClick={() => navigate('/sales/new')}
                    className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    {t('dashboard.newSale')}
                  </button>
                }
              />
            </Card>
          ) : (
            <Card className="divide-y divide-slate-50">
              {activity.map((item) => (
                <div key={`${item.kind}-${item.id}`} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                      item.kind === 'expense' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    {item.kind === 'expense' ? <ArrowDownIcon size={16} /> : <CoinsIcon size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700">{item.title}</p>
                    <p className="truncate text-xs text-slate-400">
                      {item.subtitle ? `${item.subtitle} • ` : ''}
                      {formatRelative(item.at, lang)} {formatTime(item.at, lang)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold ${
                      item.amountTone === 'out' ? 'text-red-500' : 'text-emerald-600'
                    }`}
                  >
                    {item.amountTone === 'out' ? '−' : '+'}
                    {money(item.amount ?? 0)}
                  </span>
                </div>
              ))}
            </Card>
          )}
        </CardSection>
      </Page>
    </>
  )
}
