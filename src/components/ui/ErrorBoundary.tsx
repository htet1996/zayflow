// React Error Boundary — catches render errors so the app doesn't white-screen.
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ZayFlow ErrorBoundary]', error.message, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback

      return (
        <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-red-50 text-3xl text-red-500">
            ⚠️
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-800">တစ်ခုခု မှားယွင်းသွားပါသည်</h2>
            <p className="mt-1 text-sm text-slate-500">ကျေးဇူးပြု၍ စာမျက်နှာကို ပြန်လည်စတင်ပါ</p>
          </div>
          <button
            onClick={() => window.location.assign('/')}
            className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white"
          >
            ပင်မစာမျက်နှာသို့ ပြန်သွားမည်
          </button>
          {this.state.error && (
            <details className="mt-2 max-w-full text-left">
              <summary className="cursor-pointer text-xs text-slate-400">အသေးစိတ်</summary>
              <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
                {this.state.error.message}
              </pre>
            </details>
          )}
        </div>
      )
    }

    return this.props.children
  }
}
