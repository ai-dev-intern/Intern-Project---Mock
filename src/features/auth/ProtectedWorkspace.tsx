import { Navigate, Outlet } from 'react-router'
import { ResourceStatus } from '@/components/shared/ui'
import { config } from '@/app/config'
import { useAuth } from '@/app/AuthContext'
import SignIn from './SignIn'
import ChooseWorkspaceRole from './ChooseWorkspaceRole'

export default function ProtectedWorkspace() {
  const { session, ready } = useAuth()
  if (!config.authEnabled) return <Outlet />
  if (!ready) return <ResourceStatus loading error="" refresh={() => undefined} />
  if (session?.recovery) return <Navigate to="/auth/callback" replace />
  if (!session) return <SignIn />
  return session.workspaceRole ? <Outlet /> : <ChooseWorkspaceRole />
}
