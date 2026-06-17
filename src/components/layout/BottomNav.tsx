import { NavLink } from 'react-router-dom'
import { clsx } from 'clsx'
import { useI18n } from '@/i18n/I18nContext'
import { HomeIcon, CartIcon, WalletIcon, BoxIcon, MenuIcon } from '@/components/ui/icons'
import type { ComponentType } from 'react'

interface NavItem {
  to: string
  labelKey: string
  Icon: ComponentType<{ size?: number }>
  end?: boolean
}

const ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', Icon: HomeIcon, end: true },
  { to: '/sales', labelKey: 'nav.sales', Icon: CartIcon },
  { to: '/debt', labelKey: 'nav.debt', Icon: WalletIcon },
  { to: '/products', labelKey: 'nav.stock', Icon: BoxIcon },
  { to: '/more', labelKey: 'nav.more', Icon: MenuIcon },
]

// Fixed bottom navigation with large touch targets and safe-area padding.
export function BottomNav() {
  const { t } = useI18n()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-100 bg-white/95 shadow-nav backdrop-blur bottom-safe">
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {ITEMS.map(({ to, labelKey, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(
                'flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors',
                isActive ? 'text-brand-600' : 'text-slate-400',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={clsx(
                    'grid place-items-center rounded-xl px-4 py-1 transition-colors',
                    isActive && 'bg-brand-50',
                  )}
                >
                  <Icon size={23} />
                </span>
                <span>{t(labelKey)}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
