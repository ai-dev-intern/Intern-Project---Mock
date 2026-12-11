import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Save } from 'lucide-react'
import { Card, CardHead, Field, PageHeader } from '@/components/shared/ui'
import { Button } from '@/components/ui/button'
import { useWorkspace } from '@/stores/workspace'
import { useDeveloper } from '@/stores/developer'
import { notify } from '@/stores/notifications'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter a display name.').max(50),
  goal: z.number().int().min(1, 'Set a goal of at least one post.').max(100),
  linkedinLimit: z.number().int().min(100, 'Use a limit of at least 100 characters.').max(10000),
  reminder: z.string().trim().max(180),
})
export default function Settings() {
  const workspace = useWorkspace()
  const consistency = useDeveloper((state) => state.flags.consistency)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: workspace })
  return (
    <div className="flow">
      <PageHeader
        title="Settings"
        description="Manage your workspace preferences and publishing defaults."
      />
      <Card className="settings-card">
        <CardHead title="Workspace preferences" description="Settings are saved in this browser." />
        <form
          className="form-stack"
          onSubmit={handleSubmit((values) => {
            workspace.update(values)
            notify('Settings saved.')
          })}
        >
          <Field label="Display name">
            <input {...register('name')} aria-invalid={!!errors.name} />
          </Field>
          <Field label="Theme">
            <select
              value={workspace.theme}
              onChange={(event) =>
                workspace.update({ theme: event.target.value as 'light' | 'dark' })
              }
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </Field>
          <Field label="LinkedIn character limit">
            <input
              type="number"
              {...register('linkedinLimit', { valueAsNumber: true })}
              aria-invalid={!!errors.linkedinLimit}
            />
          </Field>
          {consistency && (
            <>
              <Field label="Weekly publishing goal">
                <input
                  type="number"
                  {...register('goal', { valueAsNumber: true })}
                  aria-invalid={!!errors.goal}
                />
              </Field>
              <Field
                label="Content reminder"
                hint="Shown with your publishing goal on the dashboard."
              >
                <input {...register('reminder')} placeholder="e.g. Revisit drafts every Friday" />
              </Field>
            </>
          )}
          {Object.values(errors).map((error, index) => (
            <small className="text-danger" role="alert" key={index}>
              {error.message}
            </small>
          ))}
          <div>
            <Button type="submit">
              <Save size={16} /> Save preferences
            </Button>
          </div>
        </form>
      </Card>
      <Card className="settings-card">
        <CardHead title="Keyboard shortcuts" />
        <div className="data-row">
          <span className="row-main">Search workspace</span>
          <kbd>Ctrl / Cmd + K</kbd>
        </div>
        <div className="data-row">
          <span className="row-main">Create a post</span>
          <kbd>Ctrl / Cmd + Shift + N</kbd>
        </div>
      </Card>
    </div>
  )
}
