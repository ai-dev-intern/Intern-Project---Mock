import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardHead, ResourceStatus } from '@/components/shared/ui'
import { useResource } from '@/hooks/useResource'
import { services } from '@/services'
import type { WordPressReviewDecision, WordPressSiteApproval } from '@/services/api/contracts'
import { notify, notifyError } from '@/stores/notifications'

const statusMessage = {
  pending: 'Approval requested. Check this site again after an administrator reviews it.',
  approved: 'Site approved. Enter your WordPress credentials below.',
  rejected:
    'This site request was declined. Contact your workspace administrator if it needs another review.',
  revoked: 'Approval was revoked. Contact your workspace administrator to reconnect this site.',
}

export default function WordPressConnection({ onConnect }: { onConnect: () => Promise<void> }) {
  const reviews = useResource(services.platforms.listWordPressReviews)
  const [siteUrl, setSiteUrl] = useState('')
  const [approval, setApproval] = useState<WordPressSiteApproval & { siteUrl: string }>()
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } catch (error) {
      notifyError(error)
    } finally {
      setBusy(false)
    }
  }

  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await run(async () => {
      setApproval(await services.platforms.requestWordPressSite(siteUrl))
      if (reviews.data?.canReview) await reviews.refresh()
    })
  }

  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (approval?.status !== 'approved') return
    const form = event.currentTarget
    const data = new FormData(form)
    await run(async () => {
      await services.platforms.connectWordPress({
        siteUrl: approval.siteUrl,
        username: String(data.get('wordpressUsername') ?? ''),
        applicationPassword: String(data.get('wordpressPassword') ?? ''),
      })
      form.reset()
      notify('WordPress site connected.')
      await onConnect()
    })
  }

  async function review(site: WordPressSiteApproval, status: WordPressReviewDecision) {
    await run(async () => {
      const result = await services.platforms.reviewWordPressSite(site, status)
      setApproval((current) =>
        current?.hostname === site.hostname ? { ...current, status: result.status } : current,
      )
      notify(`WordPress site ${result.status}.`)
      await reviews.refresh()
    })
  }

  return (
    <>
      <Card>
        <CardHead
          title="Connect a WordPress site"
          description="Enter the HTTPS URL of a WordPress site you are authorized to publish to."
        />
        <form className="form-stack wordpress-connect" onSubmit={(event) => void request(event)}>
          <label className="field">
            WordPress site URL
            <input
              type="url"
              required
              value={siteUrl}
              disabled={busy}
              placeholder="https://blog.example.com"
              onChange={(event) => {
                setSiteUrl(event.target.value)
                setApproval(undefined)
              }}
            />
          </label>
          <Button disabled={busy}>
            {approval ? 'Check approval again' : 'Check site or request approval'}
          </Button>
        </form>
        {approval && (
          <p role="status" className="muted">
            {statusMessage[approval.status]}
          </p>
        )}
        {approval?.status === 'approved' && (
          <form
            key={approval.siteUrl}
            className="form-stack wordpress-connect"
            onSubmit={(event) => void connect(event)}
          >
            <label className="field">
              WordPress username
              <input name="wordpressUsername" autoComplete="username" required disabled={busy} />
            </label>
            <label className="field">
              Application password
              <input
                name="wordpressPassword"
                type="password"
                autoComplete="new-password"
                required
                disabled={busy}
              />
            </label>
            <Button disabled={busy}>Connect WordPress site</Button>
          </form>
        )}
      </Card>
      <ResourceStatus {...reviews} />
      {reviews.data?.canReview && (
        <Card>
          <CardHead title="WordPress site approvals">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void reviews.refresh()}
            >
              Refresh approvals
            </Button>
          </CardHead>
          {reviews.data.sites.length === 0 && <p className="muted">No site requests yet.</p>}
          {reviews.data.sites.map((site) => (
            <div key={site.hostname} className="flow">
              <p>
                <strong>{site.hostname}</strong> · {site.status}
              </p>
              <div className="actions">
                {site.status === 'approved' ? (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => void review(site, 'revoked')}
                  >
                    Revoke
                  </Button>
                ) : (
                  <Button disabled={busy} onClick={() => void review(site, 'approved')}>
                    Approve
                  </Button>
                )}
                {site.status === 'pending' && (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => void review(site, 'rejected')}
                  >
                    Decline
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  )
}
