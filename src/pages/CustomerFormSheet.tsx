import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { createCustomer, updateCustomer } from '@/data/customersRepo'
import { Sheet } from '@/components/ui/Sheet'
import { TextField, TextAreaField } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { useI18n } from '@/i18n/I18nContext'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/store/toastStore'
import type { Customer } from '@/lib/types'

interface CustomerFormSheetProps {
  open: boolean
  onClose: () => void
  customer?: Customer // present → edit mode
  onSaved?: (id: string) => void
}

// Shared add/edit customer sheet used by the debt list and customer detail.
export function CustomerFormSheet({ open, onClose, customer, onSaved }: CustomerFormSheetProps) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const businessId = useAuthStore((s) => s.businessId)!
  const editing = !!customer

  const initial = useMemo(
    () => ({
      name: customer?.name ?? '',
      phone: customer?.phone ?? '',
      address: customer?.address ?? '',
      note: customer?.note ?? '',
    }),
    [customer],
  )

  const [name, setName] = useState(initial.name)
  const [phone, setPhone] = useState(initial.phone)
  const [address, setAddress] = useState(initial.address)
  const [note, setNote] = useState(initial.note)
  const [busy, setBusy] = useState(false)

  // Reset fields whenever a different customer (or add mode) opens.
  useEffect(() => {
    if (open) {
      setName(initial.name)
      setPhone(initial.phone)
      setAddress(initial.address)
      setNote(initial.note)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customer?.id])

  async function save() {
    if (!name.trim()) {
      toast.error(t('common.required'))
      return
    }
    setBusy(true)
    try {
      if (editing) {
        await updateCustomer(customer!.id, { name, phone, address, note })
        toast.success(t('common.saved'))
        onSaved?.(customer!.id)
        onClose()
      } else {
        const c = await createCustomer(businessId, { name, phone, address, note })
        toast.success(t('common.saved'))
        onClose()
        if (onSaved) onSaved(c.id)
        else navigate(`/debt/${c.id}`)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? t('debt.editCustomer') : t('debt.addCustomer')}
      footer={
        <Button fullWidth size="lg" loading={busy} onClick={save}>
          {t('common.save')}
        </Button>
      }
    >
      <div className="space-y-3">
        <TextField label={t('common.name')} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        <TextField label={t('common.phone')} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <TextField label={t('common.address')} value={address} onChange={(e) => setAddress(e.target.value)} />
        <TextAreaField label={t('common.note')} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </Sheet>
  )
}
