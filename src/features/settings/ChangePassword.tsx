import { useState, type FormEvent } from 'react'
import { Field } from '@/components/shared/ui'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { auth } from '@/services/auth'
import { notify } from '@/stores/notifications'

export default function ChangePassword({ onClose }: { onClose: () => void }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const password = String(fields.get('password'))
    if (password !== fields.get('confirmation')) {
      setError('The new passwords must match.')
      return
    }
    setPending(true)
    setError('')
    try {
      await auth.changePassword(String(fields.get('currentPassword')), password)
      notify('Password changed.')
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not change your password.')
      setPending(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
      title="Change password"
      description="Enter your current ContentStudio password and choose a new one."
    >
      <form className="form-stack" onSubmit={submit}>
        <Field label="Current password">
          <input name="currentPassword" type="password" autoComplete="current-password" required />
        </Field>
        <Field label="New password">
          <input name="password" type="password" autoComplete="new-password" required />
        </Field>
        <Field label="Confirm new password">
          <input name="confirmation" type="password" autoComplete="new-password" required />
        </Field>
        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : 'Save new password'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
