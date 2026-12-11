import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  Badge,
  Card,
  CardHead,
  Empty,
  PageHeader,
  PlatformIcon,
  ResourceStatus,
} from '@/components/shared/ui'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { useAuth } from '@/app/AuthContext'
import { isBusinessPlatform } from '@/constants/businessChannels'
import { useResource } from '@/hooks/useResource'
import { services } from '@/services'
import { notify, notifyError } from '@/stores/notifications'
import type { Publication } from '@/types/content'
import { dateLabel, dayKey } from '@/utils/content'

export default function Calendar() {
  const { session } = useAuth()
  const business = session?.workspaceRole === 'business'
  const resource = useResource(services.publishing.history)
  const [month, setMonth] = useState(() => new Date())
  const [selected, setSelected] = useState(() => dayKey(new Date()))
  const [cancel, setCancel] = useState<Publication>()
  const [busy, setBusy] = useState(false)
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const offset = (first.getDay() + 6) % 7
  const scheduled = (resource.data ?? []).filter(
    (post) =>
      isBusinessPlatform(post.platform) === business &&
      post.status === 'Scheduled' &&
      post.scheduledFor,
  )
  const dayPosts = (day: string) =>
    scheduled.filter((post) => dayKey(new Date(post.scheduledFor!)) === day)
  const rows = dayPosts(selected).sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!))
  const monthLabel = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  function move(step: number) {
    const value = new Date(month.getFullYear(), month.getMonth() + step, 1)
    setMonth(value)
    setSelected(dayKey(value))
  }
  return (
    <div className="flow">
      <PageHeader
        title="Content Calendar"
        description="Review upcoming posts in your local timezone."
      />
      <ResourceStatus {...resource} />
      <div className="dashboard-charts calendar-grid">
        <Card>
          <CardHead title={monthLabel} description="Scheduled publications">
            <div className="actions">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous month"
                onClick={() => move(-1)}
              >
                <ChevronLeft size={18} />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => move(1)}>
                <ChevronRight size={18} />
              </Button>
            </div>
          </CardHead>
          <div className="calendar-days">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <div key={day} className="weekday">
                {day}
              </div>
            ))}
            {Array.from({ length: offset }, (_, index) => (
              <span key={'gap-' + index} />
            ))}
            {Array.from({ length: count }, (_, index) => {
              const date = new Date(month.getFullYear(), month.getMonth(), index + 1)
              const key = dayKey(date)
              const total = dayPosts(key).length
              return (
                <button
                  className={'day-cell ' + (selected === key ? 'selected' : '')}
                  key={key}
                  aria-pressed={selected === key}
                  aria-label={date.toLocaleDateString() + ', ' + total + ' scheduled'}
                  onClick={() => setSelected(key)}
                >
                  {index + 1}
                  {total > 0 && (
                    <span>
                      {total}{' '}
                      <span className="calendar-post-label">{total === 1 ? 'post' : 'posts'}</span>
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </Card>
        <Card>
          <CardHead
            title={new Date(selected + 'T12:00:00').toLocaleDateString(undefined, {
              month: 'long',
              day: 'numeric',
            })}
            description="Publishing queue"
          />
          {rows.map((item) => (
            <div key={item.id} className="calendar-entry">
              <div className="data-row">
                <PlatformIcon platform={item.platform} />
                <div className="row-main">
                  <strong>{item.title}</strong>
                  <small>{dateLabel(item.scheduledFor!)}</small>
                </div>
                <Badge status={item.status} simulated={item.simulated} />
              </div>
              <Button variant="ghost" size="sm" onClick={() => setCancel(item)}>
                Cancel scheduled post
              </Button>
            </div>
          ))}
          {!rows.length && (
            <Empty
              title="Nothing scheduled"
              description="Choose another day or schedule a new post."
            />
          )}
        </Card>
      </div>
      <Dialog
        open={!!cancel}
        onOpenChange={(open) => {
          if (!open && !busy) setCancel(undefined)
        }}
        title="Cancel scheduled post?"
        description="The publication will be marked as cancelled in your history."
      >
        <div className="dialog-actions">
          <Button variant="outline" disabled={busy} onClick={() => setCancel(undefined)}>
            Keep scheduled
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              if (!cancel) return
              setBusy(true)
              try {
                await services.scheduling.cancel(cancel.id)
                setCancel(undefined)
                notify('Scheduled post cancelled.')
                await resource.refresh()
              } catch (error) {
                notifyError(error)
              } finally {
                setBusy(false)
              }
            }}
          >
            Cancel post
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
