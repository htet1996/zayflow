import { useNavigate } from 'react-router-dom'
import { AppBar } from '@/components/layout/AppBar'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/Card'
import { useI18n } from '@/i18n/I18nContext'
import { useAuthStore } from '@/store/authStore'
import { useBusiness } from '@/hooks/useData'
import {
  ReceiptIcon,
  FileTextIcon,
  BellIcon,
  SettingsIcon,
  UsersIcon,
  LogOutIcon,
  ChevronRight,
} from '@/components/ui/icons'
import type { ComponentType } from 'react'

interface Item {
  to: string
  labelKey: string
  Icon: ComponentType<{ size?: number }>
  tone: string
}

const ITEMS: Item[] = [
  { to: '/expenses', labelKey: 'nav.expenses', Icon: ReceiptIcon, tone: 'bg-red-50 text-red-500' },
  { to: '/reports', labelKey: 'nav.reports', Icon: FileTextIcon, tone: 'bg-blue-50 text-blue-500' },
  { to: '/debt', labelKey: 'nav.customers', Icon: UsersIcon, tone: 'bg-brand-50 text-brand-600' },
  { to: '/reminders', labelKey: 'nav.reminders', Icon: BellIcon, tone: 'bg-amber-50 text-amber-500' },
  { to: '/settings', labelKey: 'nav.settings', Icon: SettingsIcon, tone: 'bg-slate-100 text-slate-500' },
]

export function MorePage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const business = useBusiness()

  return (
    <>
      <AppBar title={t('nav.more')} />
      <Page>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-lg font-black text-white">
            {(business?.name ?? 'Z').charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-slate-800">{business?.name}</p>
            <p className="truncate text-xs text-slate-400">
              {user?.name} • {t(`settings.${user?.role ?? 'owner'}`)}
            </p>
          </div>
        </Card>

        <Card className="divide-y divide-slate-50">
          {ITEMS.map(({ to, labelKey, Icon, tone }) => (
            <button
              key={to}
              onClick={() => navigate(to)}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50"
            >
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>
                <Icon size={20} />
              </span>
              <span className="flex-1 font-medium text-slate-700">{t(labelKey)}</span>
              <ChevronRight size={18} className="text-slate-300" />
            </button>
          ))}
        </Card>

        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3.5 font-semibold text-red-500 active:bg-slate-50"
        >
          <LogOutIcon size={20} />
          {t('settings.logout')}
        </button>

        <p className="text-center text-xs text-slate-300">ZayFlow v0.1.0</p>
      </Page>
    </>
  )
}
