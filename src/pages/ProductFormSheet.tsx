import { useEffect, useState } from 'react'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { MoneyField } from '@/components/ui/MoneyField'
import { useI18n } from '@/i18n/I18nContext'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { createProduct, updateProduct } from '@/data/productsRepo'
import { toast } from '@/store/toastStore'
import type { Product } from '@/lib/types'

interface ProductFormSheetProps {
  open: boolean
  onClose: () => void
  product?: Product // present → edit
}

export function ProductFormSheet({ open, onClose, product }: ProductFormSheetProps) {
  const { t } = useI18n()
  const currency = useUIStore((s) => s.currencySymbol)
  const businessId = useAuthStore((s) => s.businessId)!
  const editing = !!product

  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [unit, setUnit] = useState('ခု')
  const [costPrice, setCostPrice] = useState(0)
  const [sellPrice, setSellPrice] = useState(0)
  const [stockQty, setStockQty] = useState(0)
  const [lowStockThreshold, setLowStockThreshold] = useState(5)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(product?.name ?? '')
    setCategory(product?.category ?? '')
    setUnit(product?.unit ?? 'ခု')
    setCostPrice(product?.costPrice ?? 0)
    setSellPrice(product?.sellPrice ?? 0)
    setStockQty(product?.stockQty ?? 0)
    setLowStockThreshold(product?.lowStockThreshold ?? 5)
  }, [open, product])

  async function save() {
    if (!name.trim()) {
      toast.error(t('common.required'))
      return
    }
    setBusy(true)
    try {
      const input = {
        name,
        category,
        unit,
        costPrice,
        sellPrice,
        stockQty,
        lowStockThreshold,
      }
      if (editing) await updateProduct(product!.id, input)
      else await createProduct(businessId, input)
      toast.success(t('common.saved'))
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? t('stock.editProduct') : t('stock.addProduct')}
      footer={
        <Button fullWidth size="lg" loading={busy} onClick={save}>
          {t('common.save')}
        </Button>
      }
    >
      <div className="space-y-3">
        <TextField label={t('stock.productName')} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        <div className="grid grid-cols-2 gap-3">
          <TextField label={t('common.category')} value={category} onChange={(e) => setCategory(e.target.value)} />
          <TextField label={t('common.unit')} value={unit} onChange={(e) => setUnit(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <MoneyField label={t('stock.costPrice')} value={costPrice} onValueChange={setCostPrice} suffix={currency} />
          <MoneyField label={t('stock.sellPrice')} value={sellPrice} onValueChange={setSellPrice} suffix={currency} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {!editing && (
            <TextField
              label={t('stock.stockQty')}
              inputMode="numeric"
              value={String(stockQty)}
              onChange={(e) => setStockQty(parseInt(e.target.value) || 0)}
            />
          )}
          <TextField
            label={t('stock.lowStockThreshold')}
            inputMode="numeric"
            value={String(lowStockThreshold)}
            onChange={(e) => setLowStockThreshold(parseInt(e.target.value) || 0)}
            wrapClassName={editing ? 'col-span-2' : ''}
          />
        </div>
      </div>
    </Sheet>
  )
}
