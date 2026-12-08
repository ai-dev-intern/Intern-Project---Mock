import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router'
import AppLayout from '@/components/layout/AppLayout'
import { Card, Empty, ResourceStatus } from '@/components/shared/ui'
import { useDeveloper } from '@/stores/developer'
import { services } from '@/services'
import { config } from './config'

const Dashboard = lazy(() => import('@/features/dashboard/Dashboard'))
const Composer = lazy(() => import('@/features/composer/Composer'))
const Studio = lazy(() => import('@/features/ai-studio/Studio'))
const Drafts = lazy(() => import('@/features/drafts/Drafts'))
const Calendar = lazy(() => import('@/features/scheduling/Calendar'))
const History = lazy(() => import('@/features/publishing/History'))
const Integrations = lazy(() => import('@/features/platforms/Integrations'))
const Ideas = lazy(() => import('@/features/idea-bank/Ideas'))
const Analytics = lazy(() => import('@/features/analytics/Analytics'))
const Settings = lazy(() => import('@/features/settings/Settings'))
const Developer = import.meta.env.DEV ? lazy(() => import('@/features/developer/Developer')) : null
const Router = import.meta.env.MODE === 'github-pages' ? HashRouter : BrowserRouter

function NotFound() {
  return (
    <Card>
      <Empty
        title="Page unavailable"
        description="This route is unavailable in the current workspace configuration."
        route="/"
        action="Back to dashboard"
      />
    </Card>
  )
}
export default function AppRouter() {
  const scheduling = useDeveloper((state) => state.flags.scheduling)
  useEffect(() => {
    if (!scheduling) return
    const run = () => {
      void services.scheduling.processDue().catch(() => undefined)
    }
    run()
    const timer = window.setInterval(run, 15000)
    window.addEventListener('focus', run)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', run)
    }
  }, [scheduling])
  return (
    <Router>
      <Suspense
        fallback={
          <div className="main-content">
            <ResourceStatus loading error="" refresh={() => undefined} />
          </div>
        }
      >
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="create" element={<Composer />} />
            <Route path="studio" element={<Studio />} />
            <Route path="drafts" element={<Drafts />} />
            {scheduling && <Route path="calendar" element={<Calendar />} />}
            <Route path="history" element={<History />} />
            <Route path="integrations" element={<Integrations />} />
            <Route path="ideas" element={<Ideas />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<Settings />} />
            {Developer && config.devtools && <Route path="developer" element={<Developer />} />}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </Router>
  )
}
