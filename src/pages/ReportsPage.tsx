import { useMemo, useState } from 'react'
import { AppBar } from '@/components/layout/AppBar'
import { Page } from '@/components/layout/Page'
import { Card, CardSection } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useSales, usePayments, useExpenses } from '@/hooks/useData'
import {
  salesInRange,
  sumSalesTotal,
  grossProfit,
  sumExpenses,
  expensesInRange,
  cashSummary,
  topProducts,
  dailySeries,
  expensesByCategory,
} from '@/data/reportsRepo'
import { debtAging } from '@/data/debtRepo'
import {
  rangeToday,
  rangeThisWeek,
  rangeThisMonth,
  formatDate,
  type Range,
} from '@/lib/date'
import { downloadText, toCsv } from '@/lib/file'
import { toast } from '@/store/toastStore'
import {
  CoinsIcon,
  TrendingUpIcon,
  ArrowDownIcon,
  WalletIcon,
  DownloadIcon,
  PdfIcon,
} from '@/components/ui/icons'

type Period = 'today' | 'week' | 'month'

export function ReportsPage() {
  const { t } = useI18n()
  const money = useMoney()
  const sales = useSales()
  const payments = usePayments()
  const expenses = useExpenses()

  const [period, setPeriod] = useState<Period>('week')
  const range: Range = useMemo(() => {
    if (period === 'today') return rangeToday()
    if (period === 'month') return rangeThisMonth()
    return rangeThisWeek()
  }, [period])

  const periodSales = useMemo(() => salesInRange(sales, range), [sales, range])
  const periodExpenses = useMemo(() => expensesInRange(expenses, range), [expenses, range])
  const totalSales = sumSalesTotal(periodSales)
  const profit = grossProfit(periodSales)
  const totalExpenses = sumExpenses(periodExpenses)
  const netCash = cashSummary(sales, payments, expenses, range).net

  const days = period === 'month' ? 30 : 7
  const series = useMemo(() => dailySeries(sales, expenses, days), [sales, expenses, days])
  const maxBar = Math.max(1, ...series.map((p) => Math.max(p.sales, p.expenses)))

  const tops = useMemo(() => topProducts(periodSales, 5), [periodSales])
  const aging = useMemo(() => debtAging(sales, payments), [sales, payments])
  const byCategory = useMemo(() => expensesByCategory(periodExpenses), [periodExpenses])
  const maxCat = Math.max(1, ...byCategory.map((c) => c.amount))

  function exportCsv() {
    const headers = ['Invoice', 'Date', 'Customer', 'Items', 'Total', 'Paid', 'Method', 'Status']
    const rows = periodSales.map((s) => [
      s.invoiceNo,
      formatDate(s.createdAt, 'en'),
      s.customerName ?? 'Walk-in',
      s.items.length,
      s.total,
      s.paid,
      s.paymentMethod,
      s.status,
    ])
    downloadText(`zayflow-sales-${period}.csv`, toCsv(headers, rows), 'text/csv')
    toast.success(t('settings.dataExported'))
  }

  function exportPdf() {
    // Use the browser's print dialog pre-configured for PDF
    window.print()
    toast.success(t('reports.exportPdf'))
  }

  return (
    <>
      <AppBar title={t('reports.title')} />
      <Page>
        <SegmentedControl
          options={[
            { value: 'today', label: t('reports.today') },
            { value: 'week', label: t('reports.week') },
            { value: 'month', label: t('reports.month') },
          ]}
          value={period}
          onChange={setPeriod}
        />

        <div className="grid grid-cols-2 gap-3">
          <Kpi icon={<CoinsIcon size={18} />} tone="brand" label={t('reports.totalSales')} value={money(totalSales)} sub={`${periodSales.length} ${t('reports.transactions')}`} />
          <Kpi icon={<TrendingUpIcon size={18} />} tone="green" label={t('reports.totalProfit')} value={money(profit)} />
          <Kpi icon={<ArrowDownIcon size={18} />} tone="red" label={t('reports.totalExpenses')} value={money(totalExpenses)} />
          <Kpi icon={<WalletIcon size={18} />} tone="amber" label={t('reports.netCash')} value={money(netCash)} />
        </div>

        {/* Sales vs expenses chart */}
        <CardSection title={t('reports.salesVsExpenses')}>
          <Card className="p-4">
            <div className="flex items-end justify-between gap-1" style={{ height: 140 }}>
              {series.map((p) => (
                <div key={p.ts} className="flex flex-1 flex-col items-center justify-end gap-1">
                  <div className="flex w-full items-end justify-center gap-0.5" style={{ height: 110 }}>
                    <div
                      className="w-1/2 rounded-t bg-brand-500"
                      style={{ height: `${(p.sales / maxBar) * 100}%` }}
                      title={money(p.sales)}
                    />
                    <div
                      className="w-1/2 rounded-t bg-red-300"
                      style={{ height: `${(p.expenses / maxBar) * 100}%` }}
                      title={money(p.expenses)}
                    />
                  </div>
                  {days <= 7 && <span className="text-[9px] text-slate-400">{p.label}</span>}
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-500" />
                {t('nav.sales')}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-red-300" />
                {t('nav.expenses')}
              </span>
            </div>
          </Card>
        </CardSection>

        {/* Top products */}
        <CardSection title={t('reports.topProducts')}>
          <Card className="divide-y divide-slate-50">
            {tops.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">{t('reports.noData')}</p>
            ) : (
              tops.map((p, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-600">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700">{p.name}</p>
                    <p className="text-xs text-slate-400">
                      {p.qty} {t('reports.sold')}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-slate-800">{money(p.revenue)}</span>
                </div>
              ))
            )}
          </Card>
        </CardSection>

        {/* Debt aging */}
        <CardSection title={t('reports.debtAging')}>
          <Card className="space-y-2.5 p-4">
            <AgingRow label={t('reports.current')} value={money(aging.current)} tone="bg-emerald-400" amount={aging.current} max={aging.total} />
            <AgingRow label={t('reports.bucket1')} value={money(aging.week)} tone="bg-amber-400" amount={aging.week} max={aging.total} />
            <AgingRow label={t('reports.bucket2')} value={money(aging.month)} tone="bg-orange-400" amount={aging.month} max={aging.total} />
            <AgingRow label={t('reports.bucket3')} value={money(aging.old)} tone="bg-red-500" amount={aging.old} max={aging.total} />
            <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-slate-800">
              <span>{t('common.total')}</span>
              <span>{money(aging.total)}</span>
            </div>
          </Card>
        </CardSection>

        {/* Expense by category */}
        {byCategory.length > 0 && (
          <CardSection title={t('reports.expenseSummary')}>
            <Card className="space-y-2.5 p-4">
              {byCategory.map((c) => (
                <div key={c.category}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-600">{c.category}</span>
                    <span className="font-semibold text-slate-800">{money(c.amount)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-red-400" style={{ width: `${(c.amount / maxCat) * 100}%` }} />
                  </div>
                </div>
              ))}
            </Card>
          </CardSection>
        )}

        <div className="no-print flex gap-3">
          <Button variant="outline" fullWidth size="lg" leftIcon={<DownloadIcon size={18} />} onClick={exportCsv}>
            {t('reports.exportCsv')}
          </Button>
          <Button variant="primary" fullWidth size="lg" leftIcon={<PdfIcon size={18} />} onClick={exportPdf}>
            {t('reports.exportPdf')}
          </Button>
        </div>
      </Page>
    </>
  )
}

function Kpi({
  icon,
  tone,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode
  tone: 'brand' | 'green' | 'red' | 'amber'
  label: string
  value: string
  sub?: string
}) {
  const tones = {
    brand: 'text-brand-600 bg-brand-50',
    green: 'text-emerald-600 bg-emerald-50',
    red: 'text-red-500 bg-red-50',
    amber: 'text-amber-600 bg-amber-50',
  }
  return (
    <Card className="p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[13px] font-medium text-slate-500">{label}</span>
        <span className={`grid h-7 w-7 place-items-center rounded-lg ${tones[tone]}`}>{icon}</span>
      </div>
      <p className="text-lg font-bold text-slate-800">{value}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </Card>
  )
}

function AgingRow({ label, value, tone, amount, max }: { label: string; value: string; tone: string; amount: number; max: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-800">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${max > 0 ? (amount / max) * 100 : 0}%` }} />
      </div>
    </div>
  )
}
