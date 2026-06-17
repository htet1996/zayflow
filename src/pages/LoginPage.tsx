import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useI18n } from '@/i18n/I18nContext'
import { TextField } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { toast } from '@/store/toastStore'
import { seedDemoData, createFreshBusiness, DEMO_OWNER } from '@/lib/seed'
import { SparkleIcon } from '@/components/ui/icons'

type Mode = 'login' | 'signup'

export function LoginPage() {
  const navigate = useNavigate()
  const { t } = useI18n()
  const login = useAuthStore((s) => s.login)

  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ဝင်ရောက်၍မရပါ။')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!businessName.trim() || !ownerName.trim() || !email.trim() || password.length < 4) {
      setError('အချက်အလက်အားလုံး ဖြည့်ပါ (စကားဝှက် အနည်းဆုံး ၄ လုံး)။')
      return
    }
    setBusy(true)
    try {
      await createFreshBusiness({ businessName, ownerName, email, password })
      await login(email, password)
      toast.success(t('common.saved'))
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'အကောင့်ဖွင့်၍မရပါ။')
    } finally {
      setBusy(false)
    }
  }

  async function handleDemo() {
    setError('')
    setBusy(true)
    try {
      await seedDemoData()
      await login(DEMO_OWNER.email, DEMO_OWNER.password)
      toast.success('Demo အချက်အလက် ထည့်သွင်းပြီးပါပြီ')
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo ဖွင့်၍မရပါ။')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-3xl font-black text-white shadow-lg shadow-brand-600/30">
          Z
        </div>
        <h1 className="text-2xl font-black tracking-tight text-slate-800">ZayFlow</h1>
        <p className="mt-1 text-sm text-slate-500 my-text">{t('app.tagline')}</p>
      </div>

      <div className="card p-5">
        <div className="mb-4 flex rounded-xl bg-slate-100 p-1">
          <button
            onClick={() => setMode('login')}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold ${mode === 'login' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500'}`}
          >
            {t('auth.signIn')}
          </button>
          <button
            onClick={() => setMode('signup')}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold ${mode === 'signup' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500'}`}
          >
            {t('auth.signUp')}
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-3">
            <TextField
              label={t('auth.email')}
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="owner@zayflow.app"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <TextField
              label={t('auth.password')}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button type="submit" fullWidth size="lg" loading={busy}>
              {busy ? t('auth.loggingIn') : t('auth.signIn')}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSignup} className="space-y-3">
            <TextField
              label={t('auth.businessName')}
              placeholder="ရွှေဇဝါ စတိုးဆိုင်"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              required
            />
            <TextField
              label={t('auth.ownerName')}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              required
            />
            <TextField
              label={t('auth.email')}
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <TextField
              label={t('auth.password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button type="submit" fullWidth size="lg" loading={busy}>
              {t('auth.createAccount')}
            </Button>
          </form>
        )}

        <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-100" />
          {t('auth.orDemo')}
          <span className="h-px flex-1 bg-slate-100" />
        </div>

        <Button
          variant="secondary"
          fullWidth
          size="lg"
          onClick={handleDemo}
          disabled={busy}
          leftIcon={<SparkleIcon size={18} />}
        >
          {t('auth.demoLogin')}
        </Button>
        <p className="mt-2 text-center text-xs text-slate-400 my-text">{t('auth.demoHint')}</p>
      </div>
    </div>
  )
}
