import { Navigate } from 'react-router'
import { Github, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { config } from '@/app/config'
import { useAuth } from '@/app/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardHead } from '@/components/shared/ui'
import { auth } from '@/services/auth'

export default function SignIn() {
  const { session, ready, error: restoreError } = useAuth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (session) return <Navigate to="/" replace />
  return (
    <main className="auth-page">
      <Card className="auth-card">
        <div className="brand-mark"><Sparkles size={22} /></div>
        <CardHead title="Welcome to ContentStudio" description="Sign in to your private creator workspace." />
        {!config.supabaseUrl || !config.supabaseAnonKey ? (
          <p role="alert" className="text-danger">
            Hosted sign-in is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
          </p>
        ) : (
          <Button
            disabled={!ready || busy}
            onClick={() => {
              setBusy(true)
              setError('')
              void auth.signInWithGitHub().catch((cause: unknown) => {
                setError(cause instanceof Error ? cause.message : 'Could not start GitHub sign-in.')
                setBusy(false)
              })
            }}
          >
            <Github size={17} /> {busy ? 'Redirecting…' : 'Continue with GitHub'}
          </Button>
        )}
        {(error || restoreError) && <p role="alert" className="text-danger">{error || restoreError}</p>}
        <small>Saved drafts, publishing, and AI features require your account.</small>
      </Card>
    </main>
  )
}
