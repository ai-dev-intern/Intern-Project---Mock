import { useState, type FormEvent } from 'react'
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
import { platformInfo } from '@/constants/platforms'
import { useResource } from '@/hooks/useResource'
import { services } from '@/services'
import { notify, notifyError } from '@/stores/notifications'
import type { Account } from '@/types/content'

export default function Integrations() {
  const resource = useResource(services.platforms.list)
  const [confirm, setConfirm] = useState<Account>()
  const [busy, setBusy] = useState('')
  const [siteUrl, setSiteUrl] = useState('')
  const [username, setUsername] = useState('')
  const [applicationPassword, setApplicationPassword] = useState('')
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
  async function connectWordPress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy('wordpress')
    try {
      await services.platforms.connectWordPress({ siteUrl, username, applicationPassword })
      setApplicationPassword('')
      notify('WordPress test site connected.')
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
      {!config.mock && (
        <Card>
          <CardHead
            title="Connect a WordPress test site"
            description="Credentials are sent over HTTPS and stored only in the server-side credential vault."
          />
          <p className="muted">
            LinkedIn and Reddit remain previews until live app access is configured. Only connect
            a WordPress site you are authorized to use for testing.
          </p>
          <form
            className="form-stack wordpress-connect"
            onSubmit={(event) => void connectWordPress(event)}
          >
            <label className="field">
              Test site URL
              <input
                type="url"
                required
                value={siteUrl}
                onChange={(event) => setSiteUrl(event.target.value)}
                placeholder="https://your-authorized-test-site.example"
              />
            </label>
            <label className="field">
              WordPress username
              <input
                autoComplete="username"
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
            </label>
            <label className="field">
              Application password
              <input
                type="password"
                autoComplete="new-password"
                required
                value={applicationPassword}
                onChange={(event) => setApplicationPassword(event.target.value)}
              />
            </label>
            <Button disabled={!!busy}>
              <Plug size={16} /> {busy === 'wordpress' ? 'Verifying…' : 'Connect test site'}
            </Button>
          </form>
        </Card>
      )}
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
