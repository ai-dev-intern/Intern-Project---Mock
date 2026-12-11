import { Navigate, Outlet } from 'react-router'
import { ResourceStatus } from '@/components/shared/ui'
import { config } from '@/app/config'
import { useAuth } from '@/app/AuthContext'
import SignIn from './SignIn'

export default function ProtectedWorkspace() {
  const { session, ready, error } = useAuth()
  if (!config.authEnabled) return <Outlet />
  if (!ready) return <ResourceStatus loading error="" refresh={() => undefined} />
  if (error) return <Navigate to="/sign-in" replace />
  return session ? <Outlet /> : <SignIn />
}
