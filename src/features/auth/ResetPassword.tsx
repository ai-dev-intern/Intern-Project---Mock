import { useState, type FormEvent } from 'react'
import { Card, CardHead, Field } from '@/components/shared/ui'
import { Button } from '@/components/ui/button'
import { auth } from '@/services/auth'
import { notify } from '@/stores/notifications'

export default function ResetPassword() {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const password = String(data.get('password'))
    if (password !== data.get('confirmation')) {
      setError('The passwords must match.')
      return
    }
    setError('')
    setPending(true)
    try {
      await auth.resetPassword(password)
      notify('Password updated.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your password.')
      setPending(false)
    }
  }

  return (
    <main className="auth-page">
      <Card className="auth-card">
        <CardHead
          title="Set a new password"
          description="Choose a new password for ContentStudio."
        />
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <form className="form-stack" onSubmit={submit}>
          <Field label="New password">
            <input name="password" type="password" autoComplete="new-password" required />
          </Field>
          <Field label="Confirm new password">
            <input name="confirmation" type="password" autoComplete="new-password" required />
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : 'Save new password'}
          </Button>
        </form>
      </Card>
    </main>
  )
}
