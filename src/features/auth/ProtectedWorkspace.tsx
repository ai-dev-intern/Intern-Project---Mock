import { Outlet } from 'react-router'
import { ResourceStatus } from '@/components/shared/ui'
import { config } from '@/app/config'
import { useAuth } from '@/app/AuthContext'
import SignIn from './SignIn'

export default function ProtectedWorkspace() {
  const { session, ready } = useAuth()
  if (!config.authEnabled) return <Outlet />
  if (!ready) return <ResourceStatus loading error="" refresh={() => undefined} />
  return session ? <Outlet /> : <SignIn />
}
