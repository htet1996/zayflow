import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { TextField, TextAreaField } from '@/components/ui/Field'
import { MoneyField } from '@/components/ui/MoneyField'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useProducts, useCustomers } from '@/hooks/useData'
import { createSale } from '@/data/salesRepo'
import { createCustomer } from '@/data/customersRepo'
import { toast } from '@/store/toastStore'
import { formatDateInput } from '@/lib/date'
import { roundMoney } from '@/lib/id'
import {
  PlusIcon,
  MinusIcon,
  SearchIcon,
  TrashIcon,
  UsersIcon,
  CartIcon,
  ChevronRight,
} from '@/components/ui/icons'
import type { PaymentMethod, Product } from '@/lib/types'

interface CartLine {
  key: string
  productId?: string
  name: string
  unit: string
  unitPrice: number
  costPrice: number
  qty: number
  discount: number
}

const PAY_OPTIONS = (t: (k: string) => string) => [
  { value: 'cash' as PaymentMethod, label: t('pay.cash') },
  { value: 'credit' as PaymentMethod, label: t('pay.credit') },
  { value: 'qr' as PaymentMethod, label: t('pay.qr') },
]

export function NewSalePage() {
  const navigate = useNavigate()
  const { t } = useI18n()
  const money = useMoney()
  const user = useAuthStore((s) => s.user)
  const products = useProducts()
  const customers = useCustomers()
  const currency = useUIStore((s) => s.currencySymbol)

  const [lines, setLines] = useState<CartLine[]>([])
  const [customerId, setCustomerId] = useState<string | undefined>()
  const [discount, setDiscount] = useState(0)
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [paid, setPaid] = useState(0)
  const [note, setNote] = useState('')
  const [dueDate, setDueDate] = useState(formatDateInput(Date.now() + 14 * 86400000))
  const [pickerOpen, setPickerOpen] = useState(false)
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const paidEdited = useRef(false)

  const subtotal = useMemo(
    () => lines.reduce((s, l) => s + roundMoney(l.qty * l.unitPrice - l.discount), 0),
    [lines],
  )
  const total = Math.max(0, subtotal - discount)
  const balanceDue = Math.max(0, total - paid)
  const change = Math.max(0, paid - total)
  const customer = customers.find((c) => c.id === customerId)

  // Keep "paid" sensible as method/total change, unless the user typed a value.
  useEffect(() => {
    if (paidEdited.current) return
    setPaid(method === 'cash' ? total : 0)
  }, [method, total])

  function addProduct(p: Product) {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === p.id)
      if (existing) {
        return prev.map((l) => (l.productId === p.id ? { ...l, qty: l.qty + 1 } : l))
      }
      return [
        ...prev,
        {
          key: p.id,
          productId: p.id,
          name: p.name,
          unit: p.unit,
          unitPrice: p.sellPrice,
          costPrice: p.costPrice,
          qty: 1,
          discount: 0,
        },
      ]
    })
  }

  function addAdHoc(name: string, price: number) {
    setLines((prev) => [
      ...prev,
      { key: `adhoc-${Date.now()}`, name, unit: 'ခု', unitPrice: price, costPrice: 0, qty: 1, discount: 0 },
    ])
  }

  function updateLine(key: string, patch: Partial<CartLine>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)))
  }
  function removeLine(key: string) {
    setLines((prev) => prev.filter((l) => l.key !== key))
  }

  async function complete() {
    if (lines.length === 0) {
      toast.error(t('sales.emptyCart'))
      return
    }
    setSaving(true)
    try {
      const sale = await createSale({
        businessId: user!.businessId,
        customerId,
        customerName: customer?.name,
        items: lines.map((l) => ({
          productId: l.productId,
          name: l.name,
          qty: l.qty,
          unitPrice: l.unitPrice,
          costPrice: l.costPrice,
          discount: l.discount,
        })),
        discount,
        paid,
        paymentMethod: method,
        note,
        dueDate: balanceDue > 0 && customerId ? new Date(dueDate).getTime() : undefined,
        createdBy: user!.id,
      })
      toast.success(t('sales.saleSaved'))
      navigate(`/sales/${sale.id}`, { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'သိမ်း၍မရပါ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-slate-50">
      <PageHeader title={t('sales.newSale')} />

      <div className="flex-1 space-y-4 px-4 py-4 pb-44">
        {/* Customer */}
        <button
          onClick={() => setCustomerPickerOpen(true)}
          className="card flex w-full items-center gap-3 px-4 py-3 text-left"
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <UsersIcon size={20} />
          </span>
          <div className="flex-1">
            <p className="text-xs text-slate-400">{t('sales.customer')}</p>
            <p className="text-sm font-semibold text-slate-800">{customer?.name ?? t('sales.walkIn')}</p>
          </div>
          <ChevronRight size={18} className="text-slate-300" />
        </button>

        {/* Cart */}
        <Card>
          {lines.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
              <CartIcon size={28} className="text-slate-300" />
              <p className="text-sm text-slate-400">{t('sales.emptyCart')}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {lines.map((l) => (
                <div key={l.key} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800">{l.name}</p>
                    <button onClick={() => removeLine(l.key)} className="text-slate-300 hover:text-red-500">
                      <TrashIcon size={18} />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateLine(l.key, { qty: Math.max(1, l.qty - 1) })}
                        className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600 active:bg-slate-200"
                      >
                        <MinusIcon size={16} />
                      </button>
                      <input
                        className="w-12 rounded-lg border border-slate-200 py-1.5 text-center text-sm font-semibold"
                        inputMode="numeric"
                        value={l.qty}
                        onChange={(e) => updateLine(l.key, { qty: Math.max(1, parseInt(e.target.value) || 1) })}
                      />
                      <button
                        onClick={() => updateLine(l.key, { qty: l.qty + 1 })}
                        className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600 active:bg-slate-200"
                      >
                        <PlusIcon size={16} />
                      </button>
                      <span className="text-xs text-slate-400">× {money(l.unitPrice)}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-800">
                      {money(roundMoney(l.qty * l.unitPrice - l.discount))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <button
            onClick={() => setPickerOpen(true)}
            className="flex w-full items-center justify-center gap-2 border-t border-slate-100 py-3 text-sm font-semibold text-brand-600 active:bg-brand-50"
          >
            <PlusIcon size={18} />
            {t('sales.addItem')}
          </button>
        </Card>

        {/* Totals + payment */}
        {lines.length > 0 && (
          <Card className="space-y-4 p-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>{t('common.subtotal')}</span>
                <span>{money(subtotal)}</span>
              </div>
              <MoneyField
                label={t('sales.saleDiscount')}
                value={discount}
                onValueChange={setDiscount}
                suffix={currency}
              />
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-800">
                <span>{t('sales.grandTotal')}</span>
                <span className="text-brand-700">{money(total)}</span>
              </div>
            </div>

            <div>
              <p className="label">{t('sales.paymentMethod')}</p>
              <SegmentedControl options={PAY_OPTIONS(t)} value={method} onChange={setMethod} />
            </div>

            <MoneyField
              label={t('sales.amountPaid')}
              value={paid}
              onValueChange={(n) => {
                paidEdited.current = true
                setPaid(n)
              }}
              suffix={currency}
            />

            {change > 0 && (
              <div className="flex justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                <span>{t('sales.change')}</span>
                <span>{money(change)}</span>
              </div>
            )}
            {balanceDue > 0 && (
              <div className="flex justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
                <span>{t('sales.balanceDue')}</span>
                <span>{money(balanceDue)}</span>
              </div>
            )}
            {balanceDue > 0 && customerId && (
              <TextField
                label={t('sales.dueDate')}
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            )}

            <TextAreaField
              label={t('common.note')}
              placeholder={t('common.optional')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Card>
        )}
      </div>

      {/* Sticky footer CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-slate-100 bg-white/95 px-4 py-3 backdrop-blur bottom-safe">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm text-slate-500">{t('sales.grandTotal')}</span>
          <span className="text-lg font-black text-brand-700">{money(total)}</span>
        </div>
        <Button fullWidth size="lg" loading={saving} disabled={lines.length === 0} onClick={complete}>
          {t('sales.complete')}
        </Button>
      </div>

      <ProductPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        products={products}
        onPick={addProduct}
        onAdHoc={addAdHoc}
      />
      <CustomerPicker
        open={customerPickerOpen}
        onClose={() => setCustomerPickerOpen(false)}
        customers={customers}
        onPick={(id) => {
          setCustomerId(id)
          setCustomerPickerOpen(false)
        }}
        businessId={user!.businessId}
      />
    </div>
  )
}

// helper to read currency symbol for MoneyField suffix is provided via the
// `currency` prop computed at the top of NewSalePage.

function ProductPicker({
  open,
  onClose,
  products,
  onPick,
  onAdHoc,
}: {
  open: boolean
  onClose: () => void
  products: Product[]
  onPick: (p: Product) => void
  onAdHoc: (name: string, price: number) => void
}) {
  const { t } = useI18n()
  const money = useMoney()
  const [q, setQ] = useState('')
  const [adName, setAdName] = useState('')
  const [adPrice, setAdPrice] = useState(0)
  const [showAdHoc, setShowAdHoc] = useState(false)

  const filtered = products.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <Sheet open={open} onClose={onClose} title={t('sales.selectProduct')}>
      <div className="relative mb-3">
        <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="field pl-10"
          placeholder={t('common.search')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
      </div>

      <div className="max-h-[45vh] space-y-1 overflow-y-auto">
        {filtered.map((p) => (
          <button
            key={p.id}
            onClick={() => onPick(p)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left active:bg-slate-50"
          >
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-800">{p.name}</p>
              <p className="text-xs text-slate-400">
                {money(p.sellPrice)} • {t('stock.stockQty')}: {p.stockQty} {p.unit}
              </p>
            </div>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600">
              <PlusIcon size={18} />
            </span>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-400">{t('stock.noProducts')}</p>
        )}
      </div>

      {showAdHoc ? (
        <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
          <TextField placeholder={t('stock.productName')} value={adName} onChange={(e) => setAdName(e.target.value)} />
          <MoneyField value={adPrice} onValueChange={setAdPrice} placeholder={t('common.price')} />
          <div className="flex gap-2">
            <button onClick={() => setShowAdHoc(false)} className="flex-1 rounded-lg border border-slate-200 py-2 text-sm">
              {t('common.cancel')}
            </button>
            <button
              onClick={() => {
                if (adName.trim() && adPrice > 0) {
                  onAdHoc(adName.trim(), adPrice)
                  setAdName('')
                  setAdPrice(0)
                  setShowAdHoc(false)
                }
              }}
              className="flex-1 rounded-lg bg-brand-600 py-2 text-sm font-semibold text-white"
            >
              {t('common.add')}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowAdHoc(true)}
          className="mt-3 w-full rounded-xl border border-dashed border-slate-300 py-2.5 text-sm font-medium text-slate-500"
        >
          + {t('sales.addItem')} ({t('common.optional')})
        </button>
      )}
    </Sheet>
  )
}

function CustomerPicker({
  open,
  onClose,
  customers,
  onPick,
  businessId,
}: {
  open: boolean
  onClose: () => void
  customers: { id: string; name: string; phone?: string }[]
  onPick: (id?: string) => void
  businessId: string
}) {
  const { t } = useI18n()
  const [q, setQ] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [adding, setAdding] = useState(false)

  const filtered = customers.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))

  async function add() {
    if (!name.trim()) return
    const c = await createCustomer(businessId, { name, phone })
    setName('')
    setPhone('')
    setAdding(false)
    onPick(c.id)
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('sales.customer')}>
      <button
        onClick={() => onPick(undefined)}
        className="mb-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left active:bg-slate-50"
      >
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-500">
          <UsersIcon size={18} />
        </span>
        <span className="text-sm font-semibold text-slate-700">{t('sales.walkIn')}</span>
      </button>

      <div className="relative mb-2">
        <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="field pl-10"
          placeholder={t('common.search')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="max-h-[40vh] space-y-1 overflow-y-auto">
        {filtered.map((c) => (
          <button
            key={c.id}
            onClick={() => onPick(c.id)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left active:bg-slate-50"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 font-bold text-brand-600">
              {c.name.charAt(0)}
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-800">{c.name}</p>
              {c.phone && <p className="text-xs text-slate-400">{c.phone}</p>}
            </div>
          </button>
        ))}
      </div>

      {adding ? (
        <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
          <TextField placeholder={t('common.name')} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <TextField placeholder={t('common.phone')} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <div className="flex gap-2">
            <button onClick={() => setAdding(false)} className="flex-1 rounded-lg border border-slate-200 py-2 text-sm">
              {t('common.cancel')}
            </button>
            <button onClick={add} className="flex-1 rounded-lg bg-brand-600 py-2 text-sm font-semibold text-white">
              {t('common.add')}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="mt-3 w-full rounded-xl border border-dashed border-slate-300 py-2.5 text-sm font-medium text-brand-600"
        >
          + {t('debt.addCustomer')}
        </button>
      )}
      <div className="h-2" />
    </Sheet>
  )
}
