import type { HelpMessage } from '@/services/api/contracts'

const entries = [
  {
    terms: ['description', 'refine', 'template'],
    answer:
      'In Create Post, select a platform and choose Generate or Refine existing. Enter a description first if refining. You can edit, apply or dismiss the suggestion, or use a template.',
  },
  {
    terms: ['draft', 'save', 'autosave', 'edit'],
    answer:
      'Drafts save automatically while you edit. You can also use Save draft, find saved work under Drafts, and continue editing it later.',
  },
  {
    terms: ['connect', 'account', 'wordpress', 'linkedin', 'reddit'],
    answer:
      'Open Connected Platforms to manage accounts. WordPress publishing requires an authorized test site and an application password. LinkedIn and Reddit are preview-only until live access is configured.',
  },
  {
    terms: ['schedule', 'calendar', 'cancel'],
    answer:
      'Choose Schedule post, select a future date and time, and approve each selected platform version. Review or cancel pending posts from the Calendar or Publishing History.',
  },
  {
    terms: ['fail', 'failed', 'retry', 'error'],
    answer:
      'Publishing History shows each destination’s result and error. Correct account or content issues before retrying. An ambiguous WordPress response is held for review rather than automatically posted again.',
  },
  {
    terms: ['approve', 'publish', 'approval'],
    answer:
      'Every destination needs your explicit approval in the composer before a post can be published or scheduled.',
  },
]

export function getHelpAnswer(message: string, history: HelpMessage[] = []) {
  const match = [
    message,
    ...history
      .filter((turn) => turn.role === 'user')
      .reverse()
      .map((turn) => turn.text),
  ]
    .map((text) =>
      entries.find((entry) => entry.terms.some((term) => text.toLowerCase().includes(term))),
    )
    .find(Boolean)
  return match?.answer ?? 'I don’t have an answer for that in the ContentStudio help guide.'
}
