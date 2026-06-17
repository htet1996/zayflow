import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppBar } from '@/components/layout/AppBar'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Fab } from '@/components/ui/Fab'
import { Sheet, ConfirmSheet } from '@/components/ui/Sheet'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { TextField } from '@/components/ui/Field'
import { ProductFormSheet } from './ProductFormSheet'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useAuthStore } from '@/store/authStore'
import { useProducts, useStockMovements } from '@/hooks/useData'
import { isLowStock, adjustStock, deleteProduct } from '@/data/productsRepo'
import { toast } from '@/store/toastStore'
import { formatDate } from '@/lib/date'
import {
  PlusIcon,
  SearchIcon,
  BoxIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  EditIcon,
  TrashIcon,
} from '@/components/ui/icons'
import type { Product, StockMovementType } from '@/lib/types'

type Filter = 'all' | 'low'

export function ProductsPage() {
  const { t } = useI18n()
  const money = useMoney()
  const products = useProducts()
  const [params, setParams] = useSearchParams()

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [addOpen, setAddOpen] = useState(false)
  const [editProduct, setEditProduct] = useState<Product | undefined>()
  const [detailProduct, setDetailProduct] = useState<Product | undefined>()

  // Auto-open the add sheet when arriving from a dashboard quick action.
  useEffect(() => {
    if (params.get('new') === '1') {
      setAddOpen(true)
      params.delete('new')
      setParams(params, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const stockValue = useMemo(
    () => products.reduce((s, p) => s + p.costPrice * p.stockQty, 0),
    [products],
  )
  const lowCount = useMemo(() => products.filter(isLowStock).length, [products])

  const rows = useMemo(() => {
    let list = products
    if (filter === 'low') list = list.filter(isLowStock)
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || (p.category?.toLowerCase().includes(q) ?? false),
      )
    }
    return list
  }, [products, filter, query])

  // Keep the open detail sheet in sync with live product updates.
  const liveDetail = detailProduct ? products.find((p) => p.id === detailProduct.id) : undefined

  return (
    <>
      <AppBar title={t('stock.title')} />
      <Page>
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-xs text-slate-400">{t('stock.stockValue')}</p>
            <p className="mt-1 text-lg font-bold text-slate-800">{money(stockValue)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-400">{t('stock.lowBadge')}</p>
            <p className="mt-1 text-lg font-bold text-amber-600">
              {lowCount} <span className="text-sm font-normal text-slate-400">{t('common.items')}</span>
            </p>
          </Card>
        </div>

        <SegmentedControl
          options={[
            { value: 'all', label: t('common.all') },
            { value: 'low', label: t('stock.lowBadge') },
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
              icon={<BoxIcon size={28} />}
              title={t('stock.noProducts')}
              description={t('stock.noProductsHint')}
              action={
                <button
                  onClick={() => setAddOpen(true)}
                  className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  {t('stock.addProduct')}
                </button>
              }
            />
          </Card>
        ) : (
          <Card className="divide-y divide-slate-50">
            {rows.map((p) => {
              const low = isLowStock(p)
              return (
                <button
                  key={p.id}
                  onClick={() => setDetailProduct(p)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-500">
                    <BoxIcon size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{p.name}</p>
                    <p className="truncate text-xs text-slate-400">
                      {money(p.sellPrice)} {p.category ? `• ${p.category}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${low ? 'text-amber-600' : 'text-slate-700'}`}>
                      {p.stockQty} {p.unit}
                    </p>
                    {low && (
                      <Badge tone={p.stockQty <= 0 ? 'red' : 'amber'}>
                        {p.stockQty <= 0 ? t('stock.outOfStock') : t('stock.lowBadge')}
                      </Badge>
                    )}
                  </div>
                </button>
              )
            })}
          </Card>
        )}
      </Page>

      <Fab icon={<PlusIcon size={22} />} label={t('stock.addProduct')} onClick={() => setAddOpen(true)} />

      <ProductFormSheet open={addOpen} onClose={() => setAddOpen(false)} />
      <ProductFormSheet open={!!editProduct} onClose={() => setEditProduct(undefined)} product={editProduct} />

      {liveDetail && (
        <ProductDetailSheet
          product={liveDetail}
          onClose={() => setDetailProduct(undefined)}
          onEdit={() => {
            setEditProduct(liveDetail)
            setDetailProduct(undefined)
          }}
        />
      )}
    </>
  )
}

function ProductDetailSheet({
  product,
  onClose,
  onEdit,
}: {
  product: Product
  onClose: () => void
  onEdit: () => void
}) {
  const { t, lang } = useI18n()
  const money = useMoney()
  const user = useAuthStore((s) => s.user)
  const movements = useStockMovements(product.id)
  const [adjustDir, setAdjustDir] = useState<'in' | 'out' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function handleDelete() {
    await deleteProduct(product.id)
    toast.success(t('common.deleted'))
    onClose()
  }

  const MOVE_LABEL: Record<StockMovementType, string> = {
    in: t('stock.stockIn'),
    out: t('stock.stockOut'),
    adjust: t('stock.adjust'),
    sale: t('debt.sale'),
    return: t('common.update'),
  }

  return (
    <Sheet open onClose={onClose} title={product.name}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-xs text-slate-400">{t('stock.stockQty')}</p>
            <p className="text-lg font-bold text-slate-800">{product.stockQty}</p>
          </div>
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-xs text-slate-400">{t('stock.costPrice')}</p>
            <p className="text-sm font-bold text-slate-800">{money(product.costPrice)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 py-3">
            <p className="text-xs text-slate-400">{t('stock.sellPrice')}</p>
            <p className="text-sm font-bold text-brand-700">{money(product.sellPrice)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" leftIcon={<ArrowUpIcon size={18} />} onClick={() => setAdjustDir('in')}>
            {t('stock.stockIn')}
          </Button>
          <Button variant="outline" leftIcon={<ArrowDownIcon size={18} />} onClick={() => setAdjustDir('out')}>
            {t('stock.stockOut')}
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" leftIcon={<EditIcon size={18} />} onClick={onEdit}>
            {t('common.edit')}
          </Button>
          <Button variant="ghost" className="text-red-500" leftIcon={<TrashIcon size={18} />} onClick={() => setConfirmDelete(true)}>
            {t('common.delete')}
          </Button>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-slate-500">{t('stock.movementHistory')}</p>
          {movements.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-400">{t('stock.noMovements')}</p>
          ) : (
            <div className="max-h-56 divide-y divide-slate-50 overflow-y-auto">
              {movements.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-700">{MOVE_LABEL[m.type]}</p>
                    <p className="text-xs text-slate-400">
                      {formatDate(m.createdAt, lang)} {m.note ? `• ${m.note}` : ''}
                    </p>
                  </div>
                  <span className={`font-semibold ${m.qty >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {m.qty >= 0 ? '+' : ''}
                    {m.qty}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {adjustDir && (
        <StockAdjustSheet
          product={product}
          direction={adjustDir}
          onClose={() => setAdjustDir(null)}
          createdBy={user!.id}
        />
      )}

      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title={t('stock.deleteProduct')}
        message={t('common.deleteConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        danger
      />
    </Sheet>
  )
}

function StockAdjustSheet({
  product,
  direction,
  onClose,
  createdBy,
}: {
  product: Product
  direction: 'in' | 'out'
  onClose: () => void
  createdBy: string
}) {
  const { t } = useI18n()
  const [qty, setQty] = useState(1)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (qty <= 0) return
    setBusy(true)
    try {
      const delta = direction === 'in' ? qty : -qty
      await adjustStock(product.id, delta, direction, reason || (direction === 'in' ? t('stock.stockIn') : t('stock.stockOut')), createdBy)
      toast.success(t('common.saved'))
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={direction === 'in' ? t('stock.stockIn') : t('stock.stockOut')}
      footer={
        <Button fullWidth size="lg" loading={busy} onClick={submit}>
          {t('common.save')}
        </Button>
      }
    >
      <div className="space-y-3">
        <TextField
          label={t('stock.qtyChange')}
          inputMode="numeric"
          autoFocus
          value={String(qty)}
          onChange={(e) => setQty(Math.max(0, parseInt(e.target.value) || 0))}
        />
        <TextField label={t('stock.reason')} placeholder={t('common.optional')} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
    </Sheet>
  )
}
