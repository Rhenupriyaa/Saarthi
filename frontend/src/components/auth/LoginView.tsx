// Saarthi Authentication Login View (Phase 6)
// Connects to POST /api/auth/login via SaarthiContext.

import { useState } from 'react'
import { useSaarthi } from '@/context/useSaarthi'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { AlertCircle, LogIn } from 'lucide-react'

export function LoginView() {
  const { login, authError } = useSaarthi()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const displayError = localError || authError

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)

    if (!email.trim() || !password) {
      setLocalError('Please enter both your email address and password.')
      return
    }

    setSubmitting(true)
    const result = await login(email.trim(), password)
    setSubmitting(false)

    if (!result.success) {
      setLocalError(result.error)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-primary-dark)]">
            Saarthi
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            School Support & Coordination Platform
          </p>
        </div>

        <Card className="p-6">
          <CardHeader className="p-0 mb-5 flex-col items-start gap-1">
            <CardTitle className="text-lg text-[var(--color-text)]">Sign in</CardTitle>
            <CardDescription>
              Use your school staff or volunteer account to continue.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              {displayError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[var(--color-error)]/30 bg-[#F9E8E7] p-3 text-xs text-[#8E2A25]"
                >
                  <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{displayError}</span>
                </div>
              )}

              <Input
                id="login-email"
                type="email"
                label="Email Address"
                placeholder="name@saarthischool.example"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />

              <Input
                id="login-password"
                type="password"
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-9"
              >
                <LogIn className="size-4" aria-hidden="true" />
                <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
