// QR code generation wrapper around the `qrcode` library.
// Encodes payment reference info so customers can scan & pay.
import * as QRCodeLib from 'qrcode'

export interface QrData {
  businessName: string
  invoiceNo: string
  amount: number
  phone?: string
}

// Generate a QR data URL (PNG) for a payment reference.
// Returns a data:image/png;base64,… string suitable for <img src={…} />.
export async function generatePaymentQr(
  data: QrData,
  size = 240,
): Promise<string> {
  const payload = [
    `INV:${data.invoiceNo}`,
    `SHOP:${data.businessName}`,
    `AMT:${data.amount.toLocaleString()}`,
  ]
  if (data.phone) payload.push(`TEL:${data.phone}`)
  payload.push(`TS:${Date.now()}`)

  try {
    return await QRCodeLib.toDataURL(payload.join('\n'), {
      width: size,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
  } catch {
    // Fallback: return blank transparent pixel
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  }
}

// Generate an SVG string for inline rendering (lighter than canvas/PNG).
export async function generatePaymentQrSvg(
  data: QrData,
  size = 180,
): Promise<string> {
  const payload = [
    `INV:${data.invoiceNo}`,
    `SHOP:${data.businessName}`,
    `AMT:${data.amount.toLocaleString()}`,
  ]
  if (data.phone) payload.push(`TEL:${data.phone}`)

  try {
    return await QRCodeLib.toString(payload.join('\n'), {
      type: 'svg',
      width: size,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
  } catch {
    return ''
  }
}
