import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useI18n } from '@/i18n/I18nContext'
import { DownloadIcon, SparkleIcon, XIcon } from '@/components/ui/icons'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// Handles two PWA affordances: a "new version ready" reload prompt (from the
// service worker) and an "install app" banner (from beforeinstallprompt).
export function PwaPrompts() {
  const { t } = useI18n()
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installDismissed, setInstallDismissed] = useState(false)

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const showInstall = installEvent && !installDismissed
  if (!needRefresh && !showInstall) return null

  return (
    <div className="fixed inset-x-0 bottom-[5rem] z-50 flex flex-col items-center gap-2 px-4 bottom-safe">
      {needRefresh && (
        <div className="flex w-full max-w-md items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white shadow-lg animate-slide-up">
          <SparkleIcon size={20} className="text-brand-300" />
          <span className="flex-1 text-sm font-medium">{t('offline.updateReady')}</span>
          <button
            onClick={() => updateServiceWorker(true)}
            className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-semibold"
          >
            {t('offline.reload')}
          </button>
          <button onClick={() => setNeedRefresh(false)} aria-label="dismiss">
            <XIcon size={18} className="opacity-60" />
          </button>
        </div>
      )}
      {showInstall && (
        <div className="flex w-full max-w-md items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-lg ring-1 ring-slate-100 animate-slide-up">
          <DownloadIcon size={20} className="text-brand-600" />
          <span className="flex-1 text-sm font-medium text-slate-700">{t('offline.installApp')}</span>
          <button
            onClick={async () => {
              await installEvent!.prompt()
              setInstallEvent(null)
            }}
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white"
          >
            {t('offline.installApp')}
          </button>
          <button onClick={() => setInstallDismissed(true)} aria-label="dismiss">
            <XIcon size={18} className="text-slate-400" />
          </button>
        </div>
      )}
    </div>
  )
}
