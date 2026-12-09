import {
  AlertCircle,
  Check,
  CircleHelp,
  CircleX,
  Clock3,
  Globe2,
  Inbox,
  Linkedin,
  MessageCircle,
  X,
} from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { platformInfo } from '@/constants/platforms'
import type { Platform, Status } from '@/types/content'
import { Button } from '@/components/ui/button'
import { config } from '@/app/config'
import { dismiss, useNotifications } from '@/stores/notifications'

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  )
}
export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={'card ' + className} {...props} />
}
export function CardHead({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <div className="card-head">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  )
}
export function Empty({
  title,
  description,
  route,
  action,
}: {
  title: string
  description: string
  route?: string
  action?: string
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Inbox size={22} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {route && (
        <Button variant="outline" asChild>
          <Link to={route}>{action}</Link>
        </Button>
      )}
    </div>
  )
}
export function ResourceStatus({
  loading,
  error,
  refresh,
}: {
  loading: boolean
  error: string
  refresh: () => void
}) {
  if (error)
    return (
      <div className="inline-error" role="alert">
        <AlertCircle size={18} />
        <span>{error}</span>
        <Button size="sm" variant="outline" onClick={refresh}>
          Try again
        </Button>
      </div>
    )
  if (!loading) return null
  return (
    <div className="skeleton-stack" role="status" aria-label="Loading">
      <div />
      <div />
      <div />
    </div>
  )
}
export function PlatformIcon({ platform, small = false }: { platform: Platform; small?: boolean }) {
  const Icon = platform === 'linkedin' ? Linkedin : platform === 'reddit' ? MessageCircle : Globe2
  return (
    <span
      title={platformInfo[platform].label}
      className={'platform-icon platform-' + platform + (small ? ' platform-small' : '')}
    >
      <Icon size={small ? 14 : 17} strokeWidth={2.2} aria-hidden />
    </span>
  )
}
export function Badge({ status, simulated = false }: { status: Status; simulated?: boolean }) {
  const Icon =
    status === 'Published'
      ? Check
      : status === 'Scheduled'
        ? Clock3
        : status === 'Failed'
          ? CircleX
          : CircleHelp
  return (
    <span className={'badge badge-' + status.toLowerCase()}>
      <Icon size={12} />
        {status === 'Published' && (config.mock || simulated)
          ? 'Simulated published'
          : status}
    </span>
  )
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}
export function ReadableText({ children }: { children: string }) {
  return (
    <div className="readable-text">
      {children.split('\n').map((line, index) => {
        const heading = line.match(/^#{1,4}\s+(.+)/)
        if (heading) return <h4 key={index}>{heading[1]}</h4>
        if (!line.trim()) return <div className="line-break" key={index} />
        return (
          <div key={index}>
            {line
              .split(/(\*\*.+?\*\*)/g)
              .map((part, position) =>
                part.startsWith('**') ? <strong key={position}>{part.slice(2, -2)}</strong> : part,
              )}
          </div>
        )
      })}
    </div>
  )
}
export function Toasts() {
  const items = useNotifications((state) => state.items)
  return (
    <div className="toasts" aria-live="polite">
      {items.map((item) => {
        const Icon = item.kind === 'error' ? AlertCircle : Check
        return (
          <div className={'toast ' + item.kind} key={item.id}>
            <Icon size={18} />
            <span>{item.text}</span>
            <Button
              onClick={() => dismiss(item.id)}
              variant="ghost"
              size="icon"
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </Button>
          </div>
        )
      })}
    </div>
  )
}
