import { Link } from 'react-router-dom'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { useI18n } from '@/i18n/I18nContext'
import { useBusiness } from '@/hooks/useData'
import { BellIcon, WifiOffIcon } from '@/components/ui/icons'

// Top bar for the main tab screens: shop name + connection status + reminders.
export function AppBar({ title }: { title?: string }) {
  const online = useOnlineStatus()
  const { t } = useI18n()
  const business = useBusiness()

  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur top-safe">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-sm font-black text-white">
          Z
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold leading-tight text-slate-800">
            {title ?? business?.name ?? 'ZayFlow'}
          </p>
          <p className="flex items-center gap-1 text-[11px] leading-tight">
            {online ? (
              <span className="flex items-center gap-1 text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t('offline.online')}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-600">
                <WifiOffIcon size={12} />
                {t('offline.offline')}
              </span>
            )}
          </p>
        </div>
        <Link
          to="/reminders"
          className="grid h-10 w-10 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
          aria-label={t('nav.reminders')}
        >
          <BellIcon size={22} />
        </Link>
      </div>
    </header>
  )
}
