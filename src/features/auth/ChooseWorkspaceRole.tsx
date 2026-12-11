import { ArrowRight, BriefcaseBusiness, Code2, Sparkles } from 'lucide-react'
import { Card, CardHead } from '@/components/shared/ui'
import { auth, type WorkspaceRole } from '@/services/auth'

const choices = [
  {
    role: 'developer',
    title: 'Developer',
    description: 'Share project updates, technical lessons, and releases.',
    icon: Code2,
    color: 'tint-blue',
  },
  {
    role: 'business',
    title: 'Business owner',
    description: 'Plan campaigns, product announcements, and company content.',
    icon: BriefcaseBusiness,
    color: 'tint-mint',
  },
] satisfies {
  role: WorkspaceRole
  title: string
  description: string
  icon: typeof Code2
  color: string
}[]

export default function ChooseWorkspaceRole() {
  return (
    <main className="auth-page">
      <Card className="auth-card workspace-role-card">
        <div className="brand-mark" aria-hidden="true">
          <Sparkles size={20} />
        </div>
        <CardHead
          title="How will you use ContentStudio?"
          description="Choose how you want to continue for this session."
        />
        <div className="workspace-role-options">
          {choices.map(({ role, title, description, icon: Icon, color }) => (
            <button
              key={role}
              type="button"
              className="workspace-role-option"
              aria-labelledby={role + '-role-label'}
              aria-describedby={role + '-role-description'}
              onClick={() => auth.chooseWorkspaceRole(role)}
            >
              <span className={'icon-tile ' + color} aria-hidden="true">
                <Icon size={19} />
              </span>
              <span>
                <strong id={role + '-role-label'}>{title}</strong>
                <small id={role + '-role-description'}>{description}</small>
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          ))}
        </div>
      </Card>
    </main>
  )
}
