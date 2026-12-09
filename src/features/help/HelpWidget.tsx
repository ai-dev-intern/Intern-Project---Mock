import { useRef, useState, type FormEvent } from 'react'
import { LifeBuoy, Send, X } from 'lucide-react'
import { services } from '@/services'
import { Button } from '@/components/ui/button'

type Message = { role: 'user' | 'assistant'; text: string }

export default function HelpWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Ask about drafts, connected accounts, scheduling, or failed posts. I can only answer from the ContentStudio help guide.',
    },
  ])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = input.trim()
    if (!message || busy) return
    setMessages((items) => [...items, { role: 'user', text: message }])
    setInput('')
    setError('')
    setBusy(true)
    try {
      const { answer } = await services.help.ask(message)
      setMessages((items) => [...items, { role: 'assistant', text: answer }])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Help is temporarily unavailable.')
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="help-widget">
      {open && (
        <section
          id="help-panel"
          className="help-panel"
          role="dialog"
          aria-labelledby="help-title"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false)
              toggleRef.current?.focus()
            }
          }}
        >
          <header className="help-header">
            <div>
              <h2 id="help-title">ContentStudio help</h2>
              <small>Answers from the project FAQ only</small>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close help"
              onClick={() => setOpen(false)}
            >
              <X size={17} />
            </Button>
          </header>
          <div className="help-messages" aria-live="polite" aria-relevant="additions">
            {messages.map((message, index) => (
              <p className={'help-message help-' + message.role} key={index}>
                {message.text}
              </p>
            ))}
            {busy && <p className="help-message help-assistant" role="status">Thinking…</p>}
            {error && <p className="text-danger" role="alert">{error}</p>}
          </div>
          <form className="help-form" onSubmit={(event) => void submit(event)}>
            <label className="sr-only" htmlFor="help-question">Ask a question</label>
            <input
              id="help-question"
              ref={inputRef}
              maxLength={500}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask a question…"
            />
            <Button size="icon" aria-label="Send question" disabled={!input.trim() || busy}>
              <Send size={16} />
            </Button>
          </form>
        </section>
      )}
      <Button
        ref={toggleRef}
        className="help-toggle"
        aria-label={open ? 'Close help' : 'Open help'}
        aria-expanded={open}
        aria-controls="help-panel"
        onClick={() => {
          if (open) {
            setOpen(false)
          } else {
            setOpen(true)
            window.setTimeout(() => inputRef.current?.focus(), 0)
          }
        }}
      >
        {open ? <X size={20} /> : <LifeBuoy size={20} />}
        <span className="sr-only">{open ? 'Close help panel' : 'Help'}</span>
      </Button>
    </div>
  )
}
