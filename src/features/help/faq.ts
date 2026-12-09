const entries = [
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

export function getHelpAnswer(message: string) {
  const normalized = message.toLowerCase()
  const match = entries.find((entry) => entry.terms.some((term) => normalized.includes(term)))
  return match?.answer ?? 'I don’t have an answer for that in the ContentStudio help guide.'
}
