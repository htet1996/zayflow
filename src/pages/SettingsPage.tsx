import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar } from '@/components/layout/AppBar'
import { Page } from '@/components/layout/Page'
import { Card, CardSection } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { TextField, SelectField } from '@/components/ui/Field'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Sheet, ConfirmSheet } from '@/components/ui/Sheet'
import { useI18n } from '@/i18n/I18nContext'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { useBusiness, useUsers } from '@/hooks/useData'
import { updateBusiness } from '@/data/businessRepo'
import { createUser, setUserActive } from '@/data/usersRepo'
import { exportAll, importAll } from '@/lib/db'
import { seedDemoData, DEMO_OWNER } from '@/lib/seed'
import { downloadText } from '@/lib/file'
import { toast } from '@/store/toastStore'
import {
  UsersIcon,
  DownloadIcon,
  UploadIcon,
  SparkleIcon,
  PlusIcon,
  LogOutIcon,
} from '@/components/ui/icons'
import { requestNotificationPermission, supportsNotifications, sendNotification } from '@/lib/notifications'
import type { Language, Role } from '@/lib/types'

export function SettingsPage() {
  const { t, lang, setLang } = useI18n()
  const navigate = useNavigate()
  const business = useBusiness()
  const users = useUsers()
  const me = useAuthStore((s) => s.user)
  const login = useAuthStore((s) => s.login)
  const logout = useAuthStore((s) => s.logout)
  const setCurrencySymbol = useUIStore((s) => s.setCurrencySymbol)
  const burmeseDigits = useUIStore((s) => s.burmeseDigits)
  const setBurmeseDigits = useUIStore((s) => s.setBurmeseDigits)
  const notificationsEnabled = useUIStore((s) => s.notificationsEnabled)
  const setNotificationsEnabled = useUIStore((s) => s.setNotificationsEnabled)

  const isOwner = me?.role === 'owner'

  // --- Business profile form ---
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [currencySymbol, setSymbol] = useState('Ks')
  const [prefix, setPrefix] = useState('INV-')
  const [savingProfile, setSavingProfile] = useState(false)

  useEffect(() => {
    if (!business) return
    setName(business.name)
    setPhone(business.phone ?? '')
    setAddress(business.address ?? '')
    setSymbol(business.currencySymbol)
    setPrefix(business.invoicePrefix)
  }, [business])

  async function saveProfile() {
    setSavingProfile(true)
    try {
      await updateBusiness({
        name,
        phone,
        address,
        currencySymbol,
        invoicePrefix: prefix,
      })
      setCurrencySymbol(currencySymbol)
      toast.success(t('common.saved'))
    } finally {
      setSavingProfile(false)
    }
  }

  async function changeLanguage(next: Language) {
    setLang(next)
    await updateBusiness({ language: next })
  }

  function getNotiStatus(): string {
    if (!supportsNotifications()) return t('reminders.notiDenied')
    if (Notification.permission === 'granted') return t('reminders.notiAllowed')
    if (Notification.permission === 'denied') return t('reminders.notiDenied')
    return t('reminders.notiEnable')
  }

  async function handleToggleNoti() {
    if (notificationsEnabled) {
      setNotificationsEnabled(false)
      toast.success(t('reminders.notiDenied'))
      return
    }
    const ok = await requestNotificationPermission()
    if (ok) {
      setNotificationsEnabled(true)
      sendNotification(
        t('reminders.title'),
        { body: t('reminders.allGood') },
      )
      toast.success(t('reminders.notiSent'))
    } else {
      toast.error(t('reminders.notiDenied'))
    }
  }

  // --- Data management ---
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [addUserOpen, setAddUserOpen] = useState(false)

  async function handleExport() {
    const json = await exportAll()
    downloadText(`zayflow-backup-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json')
    toast.success(t('settings.dataExported'))
  }

  async function handleImportFile(file: File) {
    try {
      const text = await file.text()
      await importAll(text)
      toast.success(t('settings.dataImported'))
      setTimeout(() => window.location.assign('/login'), 600)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Import failed')
    }
  }

  async function handleReset() {
    await seedDemoData()
    await login(DEMO_OWNER.email, DEMO_OWNER.password)
    toast.success(t('common.saved'))
    navigate('/', { replace: true })
  }

  return (
    <>
      <AppBar title={t('settings.title')} />
      <Page>
        {/* Business profile */}
        <CardSection title={t('settings.businessProfile')}>
          <Card className="space-y-3 p-4">
            <TextField label={t('settings.businessName')} value={name} onChange={(e) => setName(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label={t('common.phone')} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <TextField label={t('settings.currencySymbol')} value={currencySymbol} onChange={(e) => setSymbol(e.target.value)} />
            </div>
            <TextField label={t('common.address')} value={address} onChange={(e) => setAddress(e.target.value)} />
            <TextField label={t('settings.invoicePrefix')} value={prefix} onChange={(e) => setPrefix(e.target.value)} hint={`${prefix}000001`} />
            <Button fullWidth loading={savingProfile} onClick={saveProfile} disabled={!isOwner}>
              {t('common.save')}
            </Button>
          </Card>
        </CardSection>

        {/* Notifications */}
        <CardSection title={t('settings.notifications')}>
          <Card className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-700">{t('settings.notiEnableDesc')}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {!supportsNotifications()
                    ? 'ဤဘရောက်ဆာတွင် မရနိုင်ပါ'
                    : getNotiStatus()}
                </p>
              </div>
              <button
                onClick={handleToggleNoti}
                disabled={!supportsNotifications()}
                className={`relative ml-3 h-6 w-11 shrink-0 rounded-full transition-colors ${
                  notificationsEnabled ? 'bg-brand-600' : 'bg-slate-300'
                } disabled:opacity-40`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </Card>
        </CardSection>

        {/* Language + display */}
        <CardSection title={t('settings.language')}>
          <Card className="space-y-3 p-4">
            <SegmentedControl
              options={[
                { value: 'my' as Language, label: t('settings.burmese') },
                { value: 'en' as Language, label: t('settings.english') },
              ]}
              value={lang}
              onChange={changeLanguage}
            />
            <label className="flex items-center justify-between">
              <span className="text-sm text-slate-600">မြန်မာဂဏန်း (၁၂၃) ဖြင့်ပြရန်</span>
              <button
                onClick={() => setBurmeseDigits(!burmeseDigits)}
                className={`relative h-6 w-11 rounded-full transition-colors ${burmeseDigits ? 'bg-brand-600' : 'bg-slate-300'}`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${burmeseDigits ? 'translate-x-5' : 'translate-x-0.5'}`}
                />
              </button>
            </label>
          </Card>
        </CardSection>

        {/* Users */}
        {isOwner && (
          <CardSection
            title={t('settings.userManagement')}
            action={
              <button onClick={() => setAddUserOpen(true)} className="flex items-center gap-1 text-sm font-semibold text-brand-600">
                <PlusIcon size={16} />
                {t('settings.addUser')}
              </button>
            }
          >
            <Card className="divide-y divide-slate-50">
              {users.map((u) => (
                <div key={u.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600">
                    <UsersIcon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{u.name}</p>
                    <p className="truncate text-xs text-slate-400">{u.email}</p>
                  </div>
                  <Badge tone={u.role === 'owner' ? 'brand' : 'slate'}>{t(`settings.${u.role}`)}</Badge>
                  {u.id !== me?.id && (
                    <button
                      onClick={() => setUserActive(u.id, !u.active)}
                      className={`text-xs font-semibold ${u.active ? 'text-red-500' : 'text-emerald-600'}`}
                    >
                      {u.active ? t('settings.deactivate') : t('settings.activate')}
                    </button>
                  )}
                </div>
              ))}
            </Card>
          </CardSection>
        )}

        {/* Data */}
        <CardSection title={t('settings.data')}>
          <Card className="divide-y divide-slate-50">
            <button onClick={handleExport} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-500">
                <DownloadIcon size={20} />
              </span>
              <span className="flex-1 font-medium text-slate-700">{t('settings.exportData')}</span>
            </button>
            <button onClick={() => fileRef.current?.click()} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-500">
                <UploadIcon size={20} />
              </span>
              <span className="flex-1 font-medium text-slate-700">{t('settings.importData')}</span>
            </button>
            <button onClick={() => setConfirmReset(true)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-500">
                <SparkleIcon size={20} />
              </span>
              <span className="flex-1 font-medium text-slate-700">{t('settings.resetDemo')}</span>
            </button>
          </Card>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleImportFile(f)
              e.target.value = ''
            }}
          />
        </CardSection>

        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3.5 font-semibold text-red-500 active:bg-slate-50"
        >
          <LogOutIcon size={20} />
          {t('settings.logout')}
        </button>

        <p className="text-center text-xs text-slate-300">
          ZayFlow {t('settings.version')} 0.1.0
        </p>
      </Page>

      <AddUserSheet open={addUserOpen} onClose={() => setAddUserOpen(false)} businessId={me?.businessId ?? ''} />

      <ConfirmSheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
        title={t('settings.resetDemo')}
        message={t('settings.confirmReset')}
        confirmLabel={t('common.confirm')}
        cancelLabel={t('common.cancel')}
        danger
      />
    </>
  )
}

function AddUserSheet({ open, onClose, businessId }: { open: boolean; onClose: () => void; businessId: string }) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('staff')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setName('')
      setEmail('')
      setPassword('')
      setRole('staff')
    }
  }, [open])

  async function save() {
    if (!name.trim() || !email.trim() || password.length < 4) {
      toast.error('အချက်အလက်အားလုံး ဖြည့်ပါ (စကားဝှက် ၄ လုံးအထက်)')
      return
    }
    setBusy(true)
    try {
      await createUser({ businessId, name, email, password, role })
      toast.success(t('common.saved'))
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('settings.addUser')}
      footer={
        <Button fullWidth size="lg" loading={busy} onClick={save}>
          {t('common.save')}
        </Button>
      }
    >
      <div className="space-y-3">
        <TextField label={t('common.name')} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        <TextField label={t('auth.email')} type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <TextField label={t('auth.password')} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <SelectField label={t('settings.role')} value={role} onChange={(e) => setRole(e.target.value as Role)}>
          <option value="staff">{t('settings.staff')}</option>
          <option value="owner">{t('settings.owner')}</option>
        </SelectField>
      </div>
    </Sheet>
  )
}
