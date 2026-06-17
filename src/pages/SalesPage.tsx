import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar } from '@/components/layout/AppBar'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { Fab } from '@/components/ui/Fab'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useSales } from '@/hooks/useData'
import { searchSales } from '@/data/salesRepo'
import { formatDate, formatTime } from '@/lib/date'
import { CartIcon, PlusIcon, SearchIcon, ChevronRight } from '@/components/ui/icons'
import type { Sale, SaleStatus } from '@/lib/types'

const STATUS_TONE: Record<SaleStatus, 'green' | 'amber' | 'red'> = {
  paid: 'green',
  partial: 'amber',
  unpaid: 'red',
}

function groupByDay(sales: Sale[]): { day: number; items: Sale[] }[] {
  const map = new Map<number, Sale[]>()
  for (const s of sales) {
    const d = new Date(s.createdAt)
    const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const list = map.get(key) ?? []
    list.push(s)
    map.set(key, list)
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([day, items]) => ({ day, items }))
}

export function SalesPage() {
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const money = useMoney()
  const sales = useSales()
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => searchSales(sales, query), [sales, query])
  const groups = useMemo(() => groupByDay(filtered), [filtered])

  return (
    <>
      <AppBar title={t('sales.title')} />
      <Page>
        <div className="relative">
          <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="field pl-10"
            placeholder={t('sales.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <Card>
            <EmptyState
              icon={<CartIcon size={28} />}
              title={query ? t('reports.noData') : t('sales.noSales')}
              description={query ? undefined : t('sales.noSalesHint')}
              action={
                !query && (
                  <button
                    onClick={() => navigate('/sales/new')}
                    className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    {t('sales.newSale')}
                  </button>
                )
              }
            />
          </Card>
        ) : (
          groups.map((g) => (
            <div key={g.day} className="space-y-2">
              <p className="px-1 text-xs font-semibold text-slate-400">{formatDate(g.day, lang)}</p>
              <Card className="divide-y divide-slate-50">
                {g.items.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => navigate(`/sales/${s.id}`)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-slate-800">{s.invoiceNo}</span>
                        <Badge tone={STATUS_TONE[s.status]}>{t(`status.${s.status}`)}</Badge>
                      </div>
                      <p className="truncate text-xs text-slate-400">
                        {(s.customerName ?? t('sales.walkIn')) + ' • ' + formatTime(s.createdAt, lang)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-800">{money(s.total)}</p>
                      <p className="text-xs text-slate-400">
                        {s.items.length} {t('common.items')}
                      </p>
                    </div>
                    <ChevronRight size={18} className="text-slate-300" />
                  </button>
                ))}
              </Card>
            </div>
          ))
        )}
      </Page>

      <Fab icon={<PlusIcon size={22} />} label={t('sales.newSale')} onClick={() => navigate('/sales/new')} />
    </>
  )
}
