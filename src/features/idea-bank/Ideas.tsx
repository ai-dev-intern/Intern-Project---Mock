import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, Lightbulb, Plus, Trash2 } from 'lucide-react'
import { Card, CardHead, Empty, Field, PageHeader } from '@/components/shared/ui'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { repository } from '@/services'
import { notify, notifyError } from '@/stores/notifications'
import type { Idea } from '@/types/content'
import { dateLabel } from '@/utils/content'

const schema = z.object({
  text: z
    .string()
    .trim()
    .min(3, 'Write at least three characters.')
    .max(800, 'Keep ideas under 800 characters.'),
})
export default function Ideas() {
  const [query, setQuery] = useSearchParams()
  const [ideas, setIdeas] = useState(() => repository.read().ideas)
  const [remove, setRemove] = useState<Idea>()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { text: '' },
  })
  function save(ideas: Idea[]) {
    repository.save({ ...repository.read(), ideas })
    setIdeas(ideas)
  }
  return (
    <div className="flow">
      <PageHeader
        title="Idea Bank"
        description="Capture ideas and bring them into the composer when you’re ready."
      >
        <Button onClick={() => setQuery({ new: '1' })}>
          <Plus size={17} /> Save an idea
        </Button>
      </PageHeader>
      <Card>
        <CardHead title="Saved ideas" description={ideas.length + ' in your workspace'} />
        {ideas.map((idea) => (
          <div className="data-row" key={idea.id}>
            <span className="icon-tile tint-amber">
              <Lightbulb size={17} />
            </span>
            <div className="row-main">
              <strong>{idea.text}</strong>
              <small>{dateLabel(idea.date)}</small>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to={'/create?idea=' + idea.id}>
                Use idea <ArrowRight size={14} />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete idea"
              onClick={() => setRemove(idea)}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        ))}
        {!ideas.length && (
          <Empty
            title="No saved ideas"
            description="Save a topic, question, or lesson to start your list."
          />
        )}
      </Card>
      <Dialog
        open={query.has('new')}
        onOpenChange={(open) => {
          if (!open) {
            reset()
            setQuery({})
          }
        }}
        title="Save an idea"
        description="Capture a topic, first line, or a few notes."
      >
        <form
          className="form-stack"
          onSubmit={handleSubmit(({ text }) => {
            try {
              save([
                { id: crypto.randomUUID(), text, date: new Date().toISOString() },
                ...repository.read().ideas,
              ])
              reset()
              setQuery({})
              notify('Idea saved.')
            } catch (error) {
              notifyError(error)
            }
          })}
        >
          <Field label="Idea">
            <textarea rows={4} {...register('text')} aria-invalid={!!errors.text} />
          </Field>
          {errors.text && (
            <small className="text-danger" role="alert">
              {errors.text.message}
            </small>
          )}
          <div className="dialog-actions">
            <Button type="submit">Save idea</Button>
          </div>
        </form>
      </Dialog>
      <Dialog
        open={!!remove}
        onOpenChange={(open) => {
          if (!open) setRemove(undefined)
        }}
        title="Delete this idea?"
        description="The idea will be removed from your Idea Bank."
      >
        <div className="dialog-actions">
          <Button variant="outline" onClick={() => setRemove(undefined)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              try {
                save(repository.read().ideas.filter((idea) => idea.id !== remove?.id))
                setRemove(undefined)
                notify('Idea deleted.')
              } catch (error) {
                notifyError(error)
              }
            }}
          >
            Delete idea
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
