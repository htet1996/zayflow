// QR Code display component for invoice payment references.
import { useEffect, useState } from 'react'
import { generatePaymentQr } from '@/lib/qrcode'
import { Spinner } from './EmptyState'

interface QRCodeProps {
  businessName: string
  invoiceNo: string
  amount: number
  phone?: string
  size?: number
  className?: string
}

export function PaymentQRCode({
  businessName,
  invoiceNo,
  amount,
  phone,
  size = 180,
  className = '',
}: QRCodeProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    generatePaymentQr({ businessName, invoiceNo, amount, phone }, size)
      .then((url) => {
        if (!cancelled) setDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [businessName, invoiceNo, amount, phone, size])

  if (error) {
    return (
      <div className={`grid place-items-center rounded-xl bg-slate-50 text-xs text-slate-400 ${className}`}
        style={{ width: size, height: size }}>
        QR Error
      </div>
    )
  }

  if (!dataUrl) {
    return (
      <div className={`grid place-items-center rounded-xl bg-slate-50 ${className}`}
        style={{ width: size, height: size }}>
        <Spinner />
      </div>
    )
  }

  return (
    <div className={`grid place-items-center ${className}`}>
      <img
        src={dataUrl}
        alt={`QR ${invoiceNo}`}
        width={size}
        height={size}
        className="rounded-xl"
        style={{ imageRendering: 'pixelated' }}
      />
      <p className="mt-1 text-[10px] text-slate-400">
        {invoiceNo} — {amount.toLocaleString()} Ks
      </p>
    </div>
  )
}
