import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar } from '@/components/layout/AppBar'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Fab } from '@/components/ui/Fab'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { CustomerFormSheet } from './CustomerFormSheet'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useCustomers, useSales, usePayments } from '@/hooks/useData'
import { computeBalances, totalOutstanding } from '@/data/debtRepo'
import { PlusIcon, SearchIcon, ChevronRight, WalletIcon, PhoneIcon } from '@/components/ui/icons'

type Filter = 'owing' | 'all'

export function DebtPage() {
  const navigate = useNavigate()
  const { t } = useI18n()
  const money = useMoney()
  const customers = useCustomers()
  const sales = useSales()
  const payments = usePayments()

  const [filter, setFilter] = useState<Filter>('owing')
  const [query, setQuery] = useState('')
  const [addOpen, setAddOpen] = useState(false)

  const balances = useMemo(() => computeBalances(sales, payments), [sales, payments])
  const outstanding = useMemo(() => totalOutstanding(sales, payments), [sales, payments])

  const rows = useMemo(() => {
    let list = customers.map((c) => ({ customer: c, balance: balances.get(c.id) ?? 0 }))
    if (filter === 'owing') list = list.filter((r) => r.balance > 0)
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      list = list.filter(
        (r) => r.customer.name.toLowerCase().includes(q) || (r.customer.phone?.includes(q) ?? false),
      )
    }
    return list.sort((a, b) => b.balance - a.balance || a.customer.name.localeCompare(b.customer.name))
  }, [customers, balances, filter, query])

  return (
    <>
      <AppBar title={t('debt.title')} />
      <Page>
        <Card className="bg-gradient-to-br from-amber-500 to-amber-600 p-4 text-white">
          <p className="text-sm opacity-90">{t('debt.totalOwed')}</p>
          <p className="mt-1 text-2xl font-black">{money(outstanding)}</p>
        </Card>

        <SegmentedControl
          options={[
            { value: 'owing', label: t('debt.owesYou') },
            { value: 'all', label: t('common.all') },
          ]}
          value={filter}
          onChange={setFilter}
        />

        <div className="relative">
          <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="field pl-10"
            placeholder={t('common.search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {rows.length === 0 ? (
          <Card>
            <EmptyState
              icon={<WalletIcon size={28} />}
              title={filter === 'owing' ? t('debt.allSettled') : t('debt.noCustomers')}
              description={filter === 'owing' ? undefined : t('debt.noCustomersHint')}
              action={
                <button
                  onClick={() => setAddOpen(true)}
                  className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  {t('debt.addCustomer')}
                </button>
              }
            />
          </Card>
        ) : (
          <Card className="divide-y divide-slate-50">
            {rows.map(({ customer, balance }) => (
              <button
                key={customer.id}
                onClick={() => navigate(`/debt/${customer.id}`)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 font-bold text-brand-600">
                  {customer.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{customer.name}</p>
                  {customer.phone && (
                    <p className="flex items-center gap-1 text-xs text-slate-400">
                      <PhoneIcon size={12} />
                      {customer.phone}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  {balance > 0 ? (
                    <>
                      <p className="text-sm font-bold text-amber-600">{money(balance)}</p>
                      <p className="text-[11px] text-slate-400">{t('debt.owesYou')}</p>
                    </>
                  ) : (
                    <p className="text-xs font-medium text-emerald-600">{t('debt.settled')}</p>
                  )}
                </div>
                <ChevronRight size={18} className="text-slate-300" />
              </button>
            ))}
          </Card>
        )}
      </Page>

      <Fab icon={<PlusIcon size={22} />} label={t('debt.addCustomer')} onClick={() => setAddOpen(true)} />
      <CustomerFormSheet open={addOpen} onClose={() => setAddOpen(false)} />
    </>
  )
}
