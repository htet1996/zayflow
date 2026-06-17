import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { useI18n } from '@/i18n/I18nContext'
import { WifiOffIcon } from '@/components/ui/icons'

// Slim banner shown only while offline, reassuring the user their data is safe.
export function OfflineBanner() {
  const online = useOnlineStatus()
  const { t } = useI18n()
  if (online) return null
  return (
    <div className="flex items-center justify-center gap-2 bg-amber-500 px-4 py-1.5 text-center text-xs font-medium text-white">
      <WifiOffIcon size={14} />
      {t('offline.offlineBanner')}
    </div>
  )
}
