import { Navigate } from 'react-router'
import { ArrowRight, Github, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { config } from '@/app/config'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardHead, Field } from '@/components/shared/ui'
import { auth } from '@/services/auth'

type Mode = 'signup' | 'login'

export default function SignIn() {
  const { session, ready, error: restoreError } = useAuth()
  const [email, setEmail] = useState(() => auth.lastEmail)
  const [mode, setMode] = useState<Mode>(() => (auth.lastEmail ? 'login' : 'signup'))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<'form' | 'github' | null>(null)
  const signup = mode === 'signup'

  if (session) return <Navigate to="/" replace />

  function changeMode(next: Mode) {
    setMode(next)
    setError('')
    setNotice('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const credentials = {
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    }
    const username = String(form.get('username') ?? '').trim()
    if (signup && !username) {
      setError('Enter a username.')
      return
    }
    setPending('form')
    setError('')
    setNotice('')
    try {
      if (signup) {
        const session = await auth.signUp({ ...credentials, username })
        if (!session) {
          setMode('login')
          setNotice('Check your inbox for a confirmation link. Once confirmed, log in below.')
        }
      } else {
        await auth.signIn(credentials)
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not complete authentication. Try again.',
      )
    } finally {
      setPending(null)
    }
  }

  return (
    <main className="auth-page">
      <Card className="auth-card">
        <div className="brand-mark" aria-hidden="true">
          <Sparkles size={20} />
        </div>
        <CardHead
          title={signup ? 'Create your account' : 'Log in'}
          description={
            signup ? `Get started with ${config.name}.` : `Welcome back to ${config.name}.`
          }
        />
        {!config.supabaseUrl || !config.supabaseAnonKey ? (
          <p role="alert" className="text-danger">
            Account access is unavailable. Contact your workspace administrator.
          </p>
        ) : (
          <>
            {notice && (
              <p className="auth-notice" role="status">
                {notice}
              </p>
            )}
            {(error || (!notice && restoreError)) && (
              <p className="auth-error" role="alert">
                {error || restoreError}
              </p>
            )}
            <form key={mode} className="form-stack" onSubmit={submit}>
              {signup && (
                <Field label="Username">
                  <input name="username" autoComplete="nickname" maxLength={80} required />
                </Field>
              )}
              <Field label="Email address">
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                />
              </Field>
              <Field label="Password">
                <input
                  type="password"
                  name="password"
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  required
                />
              </Field>
              <Button type="submit" disabled={!ready || !!pending}>
                {pending === 'form'
                  ? signup
                    ? 'Creating account…'
                    : 'Logging in…'
                  : signup
                    ? 'Create account'
                    : 'Log in'}
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
            </form>
            <div className="auth-alternative">
              <span>or</span>
            </div>
            <Button
              variant="outline"
              disabled={!ready || !!pending}
              onClick={() => {
                setPending('github')
                setError('')
                void auth.signInWithGitHub().catch((cause: unknown) => {
                  setError(
                    cause instanceof Error ? cause.message : 'Could not start GitHub sign-in.',
                  )
                  setPending(null)
                })
              }}
            >
              <Github size={17} /> {pending === 'github' ? 'Redirecting…' : 'Continue with GitHub'}
            </Button>
            <div className="auth-switch">
              <span>{signup ? 'Already have an account?' : 'New to ' + config.name + '?'}</span>
              <Button
                variant="ghost"
                size="sm"
                disabled={!!pending}
                onClick={() => changeMode(signup ? 'login' : 'signup')}
              >
                {signup ? 'Log in' : 'Create a new account'}
              </Button>
            </div>
          </>
        )}
      </Card>
    </main>
  )
}
