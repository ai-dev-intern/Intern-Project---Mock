import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { auth, type AuthSession } from '@/services/auth'

const Context = createContext<{
  session: AuthSession | null
  ready: boolean
  error: string
}>({ session: null, ready: false, error: '' })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(auth.current)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const unsubscribe = auth.subscribe((session) => {
      setSession(session)
      if (session) setError('')
    })
    void auth
      .restore()
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Could not restore sign-in.'),
      )
      .finally(() => setReady(true))
    return unsubscribe
  }, [])
  return <Context.Provider value={{ session, ready, error }}>{children}</Context.Provider>
}

export const useAuth = () => useContext(Context)
