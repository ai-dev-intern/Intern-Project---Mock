import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowUpRight, CalendarDays, ListTodo, Pencil, Plus, Trash2 } from 'lucide-react'
import { Empty, Field, PageHeader } from '@/components/shared/ui'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { useAuth } from '@/app/AuthContext'
import { repository } from '@/services'
import { notify, notifyError } from '@/stores/notifications'
import type { PostTask } from '@/types/content'
import './PostTasks.css'

const filters = ['Open', 'Completed', 'All'] as const
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

function todayDate() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export default function PostTasks() {
  const { session } = useAuth()
  const business = session?.workspaceRole === 'business'
  const [query, setQuery] = useSearchParams()
  const [tasks, setTasks] = useState(() => repository.read().postTasks)
  const [filter, setFilter] = useState<(typeof filters)[number]>('Open')
  const [editing, setEditing] = useState<PostTask>()
  const [removing, setRemoving] = useState<PostTask>()
  const [error, setError] = useState<{ field: 'topic' | 'dueDate'; message: string }>()
  const completed = tasks.filter((task) => task.completed).length
  const visible = tasks.filter(
    (task) => filter === 'All' || task.completed === (filter === 'Completed'),
  )
  const formOpen = !!editing || query.has('new')

  function updateTasks(update: (current: PostTask[]) => PostTask[]) {
    const data = repository.read()
    const postTasks = update(data.postTasks)
    repository.save({ ...data, postTasks })
    setTasks(postTasks)
  }

  function closeForm() {
    setEditing(undefined)
    setError(undefined)
    if (query.has('new')) setQuery({}, { replace: true })
  }

  function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = String(form.get('topic')).trim()
    if (!text) {
      setError({ field: 'topic', message: 'Enter a post topic.' })
      return
    }
    const dueDate = String(form.get('dueDate'))
    if (dueDate && dueDate < todayDate()) {
      setError({ field: 'dueDate', message: 'Choose today or a future due date.' })
      return
    }
    const details = {
      text,
      notes: String(form.get('notes')).trim() || undefined,
      dueDate: dueDate || undefined,
    }
    try {
      if (editing) {
        updateTasks((current) => {
          const task = current.find((item) => item.id === editing.id)
          if (!task || task.completed) {
            throw new Error('This task is no longer open for editing.')
          }
          return current.map((item) => (item.id === task.id ? { ...item, ...details } : item))
        })
      } else {
        const task = { id: crypto.randomUUID(), ...details, completed: false }
        updateTasks((current) => [task, ...current])
        setFilter('Open')
      }
      notify(editing ? 'Task updated.' : 'Task added.')
      closeForm()
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <div className="flow">
      <PageHeader
        title="To-do List"
        description={
          business
            ? 'Plan and track future social posts.'
            : 'Plan future posts and turn each topic into a draft.'
        }
      >
        <Button onClick={() => setQuery({ new: '1' })}>
          <Plus size={17} /> Add task
        </Button>
      </PageHeader>

      <section className="post-task-column" aria-labelledby="post-task-heading">
        <div className="post-task-header">
          <span className="icon-tile tint-mint">
            <ListTodo size={20} />
          </span>
          <div className="post-task-progress">
            <h2 id="post-task-heading">Future posts</h2>
            <p aria-live="polite">
              {tasks.length - completed} open ? {completed} completed
            </p>
          </div>
        </div>
        <div className="post-task-filters" role="group" aria-label="Filter tasks">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>
        {visible.length ? (
          <ul className="post-task-list">
            {visible.map((task) => (
              <li key={task.id} className="post-task-row">
                <input
                  type="checkbox"
                  checked={task.completed}
                  aria-label={`Mark ${task.text} as ${task.completed ? 'open' : 'complete'}`}
                  onChange={(event) => {
                    const completed = event.target.checked
                    try {
                      updateTasks((current) =>
                        current.map((item) =>
                          item.id === task.id ? { ...item, completed } : item,
                        ),
                      )
                      notify(completed ? 'Task completed.' : 'Task reopened.')
                    } catch (error) {
                      notifyError(error)
                    }
                  }}
                />
                <div className="post-task-content">
                  <h3 className={task.completed ? 'post-task-done' : undefined}>{task.text}</h3>
                  {task.notes && <p>{task.notes}</p>}
                  {task.dueDate && (
                    <time dateTime={task.dueDate}>
                      <CalendarDays size={14} /> Due {dateFormat.format(new Date(task.dueDate))}
                    </time>
                  )}
                </div>
                <div className="post-task-actions">
                  {!business && (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={'/create?task=' + encodeURIComponent(task.id)}>
                        Start draft <ArrowUpRight size={14} />
                      </Link>
                    </Button>
                  )}
                  {!task.completed && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${task.text}`}
                      onClick={() => setEditing(task)}
                    >
                      <Pencil size={16} />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${task.text}`}
                    onClick={() => setRemoving(task)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            title={filter === 'Completed' ? 'No completed tasks' : 'No open tasks'}
            description={
              filter === 'Completed'
                ? 'Tasks appear here when you mark them complete.'
                : 'Add a post topic to start planning.'
            }
          />
        )}
      </section>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) closeForm()
        }}
        title={editing ? 'Edit task' : 'Add a post task'}
        description={
          business
            ? 'Add a topic, notes, and an optional due date.'
            : 'Add a topic and any details you want to carry into a draft.'
        }
      >
        {formOpen && (
          <form key={editing?.id ?? 'new'} className="form-stack" onSubmit={saveTask}>
            <Field label="Post topic">
              <input
                name="topic"
                defaultValue={editing?.text}
                required
                maxLength={800}
                aria-invalid={error?.field === 'topic'}
                aria-describedby={error?.field === 'topic' ? 'post-task-error' : undefined}
              />
            </Field>
            <Field label="Notes (optional)">
              <textarea name="notes" rows={4} maxLength={2000} defaultValue={editing?.notes} />
            </Field>
            <Field label="Due date (optional)">
              <input
                type="date"
                name="dueDate"
                min={todayDate()}
                defaultValue={editing?.dueDate}
                aria-invalid={error?.field === 'dueDate'}
                aria-describedby={error?.field === 'dueDate' ? 'post-task-error' : undefined}
              />
            </Field>
            {error && (
              <small id="post-task-error" className="text-danger" role="alert">
                {error.message}
              </small>
            )}
            <div className="dialog-actions">
              <Button type="button" variant="outline" onClick={closeForm}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save changes' : 'Add task'}</Button>
            </div>
          </form>
        )}
      </Dialog>
      <Dialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(undefined)
        }}
        title="Delete this task?"
        description={removing?.text ?? ''}
      >
        <div className="dialog-actions">
          <Button variant="outline" onClick={() => setRemoving(undefined)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              try {
                updateTasks((current) => current.filter((task) => task.id !== removing?.id))
                setRemoving(undefined)
                notify('Task deleted.')
              } catch (error) {
                notifyError(error)
              }
            }}
          >
            Delete task
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
