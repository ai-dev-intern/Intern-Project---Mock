import { config } from '@/app/config'

export type AuthUser = { id: string; email?: string; user_metadata?: { full_name?: string } }
export type AuthSession = {
  access_token: string
  refresh_token: string
  expires_at: number
  user: AuthUser
}

const storageKey = 'contentstudio.auth.session'
const listeners = new Set<(session: AuthSession | null) => void>()
let current: AuthSession | null = null
let restoration: Promise<AuthSession | null> | undefined

function emit(session: AuthSession | null) {
  current = session
  if (typeof localStorage !== 'undefined') {
    if (session) localStorage.setItem(storageKey, JSON.stringify(session))
    else localStorage.removeItem(storageKey)
  }
  listeners.forEach((listener) => listener(session))
}

function authUrl(path: string) {
  if (!config.supabaseUrl || !config.supabaseAnonKey)
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable hosted sign-in.')
  return config.supabaseUrl.replace(/\/$/, '') + '/auth/v1/' + path
}

async function decode(response: Response) {
  const data = await response.json().catch(() => ({}))
  if (!response.ok)
    throw new Error(
      typeof data.msg === 'string'
        ? data.msg
        : typeof data.message === 'string'
          ? data.message
          : 'Supabase authentication failed.',
    )
  return data
}

async function restoreSession(): Promise<AuthSession | null> {
  if (current && current.expires_at > Math.floor(Date.now() / 1000) + 60) return current
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const access = hash.get('access_token')
  if (access) {
    const expiresIn = Number(hash.get('expires_in') || 3600)
    const response = await fetch(authUrl('user'), {
      headers: { apikey: config.supabaseAnonKey, Authorization: 'Bearer ' + access },
    })
    const user = (await decode(response)) as AuthUser
    const session = {
      access_token: access,
      refresh_token: hash.get('refresh_token') || '',
      expires_at: Math.floor(Date.now() / 1000) + expiresIn,
      user,
    }
    emit(session)
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname + window.location.search,
    )
    return session
  }
  if (typeof localStorage === 'undefined') return null
  const stored = localStorage.getItem(storageKey)
  if (!stored) return null
  try {
    const session = JSON.parse(stored) as AuthSession
    if (session.expires_at > Math.floor(Date.now() / 1000) + 60) {
      emit(session)
      return session
    }
    if (!session.refresh_token) {
      emit(null)
      return null
    }
    const refreshed = await fetch(authUrl('token?grant_type=refresh_token'), {
      method: 'POST',
      headers: {
        apikey: config.supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    })
    const data = await decode(refreshed)
    const next = {
      access_token: data.access_token as string,
      refresh_token: data.refresh_token as string,
      expires_at: Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600),
      user: data.user as AuthUser,
    }
    emit(next)
    return next
  } catch (error) {
    emit(null)
    throw error
  }
}

export const auth = {
  restore() {
    restoration ??= restoreSession().finally(() => {
      restoration = undefined
    })
    return restoration
  },
  async signInWithGitHub() {
    const redirectTo = window.location.origin + '/auth/callback'
    window.location.assign(
      authUrl(
        'authorize?provider=github&redirect_to=' +
          encodeURIComponent(redirectTo) +
          '&apikey=' +
          encodeURIComponent(config.supabaseAnonKey),
      ),
    )
  },
  async signOut() {
    const session = current ?? (await this.restore())
    if (session) {
      const response = await fetch(authUrl('logout'), {
        method: 'POST',
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: 'Bearer ' + session.access_token,
        },
      })
      if (!response.ok) await decode(response)
    }
    emit(null)
  },
  subscribe(listener: (session: AuthSession | null) => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  get current() {
    return current
  },
}
