import { useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/lib/db'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/EmptyState'
import { ConfirmSheet, Sheet } from '@/components/ui/Sheet'
import { PaymentQRCode } from '@/components/ui/QRCode'
import { useI18n, useMoney } from '@/i18n/I18nContext'
import { useBusiness } from '@/hooks/useData'
import { deleteSale } from '@/data/salesRepo'
import { toast } from '@/store/toastStore'
import { formatDateTime } from '@/lib/date'
import {
  PrinterIcon,
  ShareIcon,
  TrashIcon,
  WalletIcon,
  QrCodeIcon,
} from '@/components/ui/icons'
import type { SaleStatus } from '@/lib/types'

const STATUS_TONE: Record<SaleStatus, 'green' | 'amber' | 'red'> = {
  paid: 'green',
  partial: 'amber',
  unpaid: 'red',
}

export function SaleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const money = useMoney()
  const business = useBusiness()
  const sale = useLiveQuery(() => (id ? db.sales.get(id) : undefined), [id])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)

  if (sale === undefined) return <Spinner label={t('common.loading')} />
  if (sale === null || !sale) {
    return (
      <div>
        <PageHeader title={t('sales.saleDetail')} />
        <p className="p-8 text-center text-slate-400">{t('reports.noData')}</p>
      </div>
    )
  }

  const balanceDue = Math.max(0, sale.total - sale.paid)

  async function handleDelete() {
    await deleteSale(sale!.id)
    toast.success(t('common.deleted'))
    navigate('/sales', { replace: true })
  }

  async function handleShare() {
    const lines = sale!.items
      .map((it) => `• ${it.name} ×${it.qty} = ${money(it.lineTotal)}`)
      .join('\n')
    const text = `${business?.name ?? 'ZayFlow'}\n${t('sales.invoiceNo')}: ${sale!.invoiceNo}\n${lines}\n${t('sales.grandTotal')}: ${money(sale!.total)}`
    try {
      if (navigator.share) {
        await navigator.share({ title: sale!.invoiceNo, text })
      } else {
        await navigator.clipboard.writeText(text)
        toast.success('ကူးယူပြီးပါပြီ')
      }
    } catch {
      /* user cancelled share */
    }
  }

  const handlePrintPdf = useCallback(() => {
    window.print()
  }, [])

  return (
    <div className="mx-auto min-h-dvh max-w-md bg-slate-50">
      <div className="no-print">
        <PageHeader
          title={t('sales.saleDetail')}
          subtitle={sale.invoiceNo}
          right={
            <button
              onClick={() => setConfirmDelete(true)}
              className="grid h-10 w-10 place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-500"
              aria-label={t('sales.deleteSale')}
            >
              <TrashIcon size={20} />
            </button>
          }
        />
      </div>

      <div className="space-y-4 p-4">
        {/* Printable invoice */}
        <Card className="print-area overflow-hidden">
          <div className="bg-gradient-to-br from-brand-600 to-brand-800 px-5 py-4 text-white">
            <p className="text-lg font-black">{business?.name ?? 'ZayFlow'}</p>
            {business?.phone && <p className="text-xs opacity-90">{business.phone}</p>}
            {business?.address && <p className="text-xs opacity-80">{business.address}</p>}
          </div>

          <div className="space-y-3 px-5 py-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-400">{t('sales.invoiceNo')}</p>
                <p className="font-bold text-slate-800">{sale.invoiceNo}</p>
              </div>
              <Badge tone={STATUS_TONE[sale.status]}>{t(`status.${sale.status}`)}</Badge>
            </div>
            <div className="flex items-start justify-between text-sm">
              <div>
                <p className="text-xs text-slate-400">{t('sales.customer')}</p>
                <p className="font-medium text-slate-700">{sale.customerName ?? t('sales.walkIn')}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">{t('common.date')}</p>
                <p className="font-medium text-slate-700">{formatDateTime(sale.createdAt, lang)}</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 border-y border-slate-100">
              {sale.items.map((it, i) => (
                <div key={i} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-800">{it.name}</p>
                    <p className="text-xs text-slate-400">
                      {it.qty} × {money(it.unitPrice)}
                      {it.discount > 0 && ` − ${money(it.discount)}`}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-800">{money(it.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>{t('common.subtotal')}</span>
                <span>{money(sale.subtotal)}</span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>{t('common.discount')}</span>
                  <span>−{money(sale.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-1.5 text-base font-bold text-slate-800">
                <span>{t('sales.grandTotal')}</span>
                <span className="text-brand-700">{money(sale.total)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>
                  {t('sales.amountPaid')} ({t(`pay.${sale.paymentMethod}`)})
                </span>
                <span>{money(sale.paid)}</span>
              </div>
              {balanceDue > 0 && (
                <div className="flex justify-between font-semibold text-amber-600">
                  <span>{t('sales.balanceDue')}</span>
                  <span>{money(balanceDue)}</span>
                </div>
              )}
            </div>

            {sale.note && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 my-text">{sale.note}</p>}

            {/* QR code (print-visible) */}
            {business && (
              <div className="flex justify-center pt-2">
                <PaymentQRCode
                  businessName={business.name ?? 'ZayFlow'}
                  invoiceNo={sale.invoiceNo}
                  amount={sale.total}
                  phone={business.phone}
                  size={140}
                />
              </div>
            )}

            <p className="pt-2 text-center text-xs text-slate-400">ZayFlow ဖြင့် ထုတ်ပေးသည် • ကျေးဇူးတင်ပါသည် 🙏</p>
          </div>
        </Card>

        {balanceDue > 0 && sale.customerId && (
          <Link
            to={`/debt/${sale.customerId}`}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-50 py-3 text-sm font-semibold text-amber-700"
          >
            <WalletIcon size={18} />
            {t('debt.recordPayment')}
          </Link>
        )}

        <div className="no-print grid grid-cols-3 gap-3">
          <Button variant="outline" size="lg" leftIcon={<QrCodeIcon size={18} />} onClick={() => setQrOpen(true)}>
            QR
          </Button>
          <Button variant="outline" size="lg" leftIcon={<PrinterIcon size={18} />} onClick={handlePrintPdf}>
            {t('common.print')}
          </Button>
          <Button variant="primary" size="lg" leftIcon={<ShareIcon size={18} />} onClick={handleShare}>
            {t('common.share')}
          </Button>
        </div>
      </div>

      {/* Full-size QR sheet */}
      <Sheet open={qrOpen} onClose={() => setQrOpen(false)} title="QR ငွေပေးချေရန်">
        <div className="flex flex-col items-center gap-4 py-4">
          {business && (
            <PaymentQRCode
              businessName={business.name ?? 'ZayFlow'}
              invoiceNo={sale.invoiceNo}
              amount={sale.total}
              phone={business.phone}
              size={240}
            />
          )}
          <p className="text-center text-sm text-slate-500">
            {business?.name ?? 'ZayFlow'} — {sale.invoiceNo}
            <br />
            {t('sales.grandTotal')}: {money(sale.total)}
          </p>
        </div>
      </Sheet>

      <ConfirmSheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title={t('sales.deleteSale')}
        message={t('common.deleteConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        danger
      />
    </div>
  )
}
