import { useState } from 'react'
import { Plug, Unplug } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import {
  Card,
  CardHead,
  PageHeader,
  PlatformIcon,
  ResourceStatus,
  Empty,
} from '@/components/shared/ui'
import { config } from '@/app/config'
import { useAuth } from '@/app/AuthContext'
import { platformInfo } from '@/constants/platforms'
import { useResource } from '@/hooks/useResource'
import { services } from '@/services'
import { notify, notifyError } from '@/stores/notifications'
import type { Account } from '@/types/content'
import BusinessIntegrations from './BusinessIntegrations'
import WordPressConnection from './WordPressConnection'

export default function Integrations() {
  const { session } = useAuth()
  return session?.workspaceRole === 'business' ? (
    <BusinessIntegrations />
  ) : (
    <DeveloperIntegrations />
  )
}

function DeveloperIntegrations() {
  const resource = useResource(services.platforms.list)
  const [confirm, setConfirm] = useState<Account>()
  const [busy, setBusy] = useState('')
  async function change(account: Account) {
    setBusy(account.id)
    try {
      await (account.connected
        ? services.platforms.disconnect(account.id)
        : services.platforms.connect(account.id))
      notify(account.connected ? 'Account disconnected.' : 'Account connected.')
      setConfirm(undefined)
      await resource.refresh()
    } catch (error) {
      notifyError(error)
    } finally {
      setBusy('')
    }
  }
  return (
    <div className="flow">
      <PageHeader
        title="Connected Platforms"
        description={
          config.mock
            ? 'Manage demonstration accounts for LinkedIn, Reddit, and blogs.'
            : 'Manage publishing accounts for LinkedIn, Reddit, and blogs.'
        }
      />
      <ResourceStatus {...resource} />
      <div className="feature-grid">
        {resource.data?.map((account) => (
          <Card className="integration-card" key={account.id}>
            <div className="integration-top">
              <PlatformIcon platform={account.platform} />
              <span
                className={'badge ' + (account.connected ? 'badge-published' : 'badge-cancelled')}
              >
                {account.connected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <CardHead
              title={
                account.platform === 'blog' ? account.detail : platformInfo[account.platform].label
              }
              description={
                account.name + (account.platform !== 'blog' ? ' · ' + account.detail : '')
              }
            />
            <Button
              variant={account.connected ? 'outline' : 'default'}
              disabled={!!busy || (!config.mock && !account.connected)}
              onClick={() => {
                if (account.connected) setConfirm(account)
                else if (config.mock) void change(account)
              }}
            >
              {account.connected ? <Unplug size={16} /> : <Plug size={16} />}
              {busy === account.id
                ? 'Updating…'
                : account.connected
                  ? 'Disconnect'
                  : config.mock
                    ? 'Connect demo account'
                    : account.platform === 'blog'
                      ? 'Connect below'
                      : 'Preview only'}
            </Button>
          </Card>
        ))}
      </div>
      {!config.mock && <WordPressConnection onConnect={resource.refresh} />}
      {resource.data?.length === 0 && (
        <Card>
          <Empty
            title="No platform accounts"
            description="The configured gateway did not return any accounts."
          />
        </Card>
      )}
      <Dialog
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open && !busy) setConfirm(undefined)
        }}
        title="Disconnect this account?"
        description="Scheduled posts for this account can fail while it is disconnected."
      >
        <div className="dialog-actions">
          <Button variant="outline" disabled={!!busy} onClick={() => setConfirm(undefined)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={!!busy}
            onClick={() => {
              if (confirm) void change(confirm)
            }}
          >
            Disconnect
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
