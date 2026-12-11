import type { GenerateRequest } from '@/services/api/contracts'
import { type Platform, type Version } from '@/types/content'
import { slugify } from '@/utils/content'

const signoffs: Record<string, string[]> = {
  English: ['What has worked for you?', 'How would you approach this?', 'What would you try next?'],
  Spanish: ['¿Qué te ha funcionado?', '¿Cómo abordarías esto?', '¿Qué probarías después?'],
  French: [
    'Qu’est-ce qui a fonctionné pour vous ?',
    'Comment aborderiez-vous cela ?',
    'Que testeriez-vous ensuite ?',
  ],
}
const editorial: Record<
  string,
  { context: string; takeaway: string; lessons: string; decisions: string }
> = {
  English: {
    context: 'Context',
    takeaway: 'Key takeaway',
    lessons: 'Lessons',
    decisions: 'Decisions and trade-offs',
  },
  Spanish: {
    context: 'Contexto',
    takeaway: 'Conclusión',
    lessons: 'Lecciones',
    decisions: 'Decisiones y compromisos',
  },
  French: {
    context: 'Contexte',
    takeaway: 'À retenir',
    lessons: 'Enseignements',
    decisions: 'Décisions et compromis',
  },
}
export function generateVersions(input: GenerateRequest) {
  const sentences = input.idea
    .trim()
    .split(/(?<=[.!?])\s+|\n+/u)
    .filter(Boolean)
  const title = sentences[0]?.replace(/[.!?]$/, '').slice(0, 100) || ''
  const result: Partial<Record<Platform, Version>> = {}
  for (const target of input.targets) {
    const settings = input.draft.settings[target]
    const previous = input.draft.versions[target]
    const copy = editorial[settings.language] || editorial.English
    const questions = signoffs[settings.language] || signoffs.English
    const offset = settings.tone === 'Conversational' ? 1 : settings.tone === 'Educational' ? 2 : 0
    const question = questions[(input.revision + offset) % questions.length]
    const max = settings.length === 'Short' ? 2 : settings.length === 'Long' ? Infinity : 5
    const facts = input.interview
      ? Object.values(input.interview)
          .filter((value) => value.trim())
          .slice(0, max)
      : sentences.slice(0, max)
    const prose = facts.join(settings.style === 'Concise' ? ' ' : '\n\n')
    const discussion = settings.purpose === 'Start a discussion'
    const context = settings.audience.trim()
      ? copy.context + ' · ' + settings.audience.trim()
      : copy.context
    if (target === 'linkedin') {
      result[target] = {
        ...previous,
        title,
        hook: settings.tone === 'Conversational' ? title + '?' : title,
        body: prose,
        cta: question,
      }
    } else if (target === 'reddit') {
      result[target] = {
        ...previous,
        title: discussion ? title + '?' : title,
        body: [prose, question].filter(Boolean).join('\n\n'),
      }
    } else {
      const heading = settings.purpose === 'Explain a topic' ? copy.lessons : copy.decisions
      const intro = facts[0] || input.idea.trim()
      const details = facts.slice(1).join('\n\n')
      result[target] = {
        ...previous,
        title,
        slug: slugify(title),
        intro,
        body: details
          ? '## ' + heading + '\n\n' + details
          : '## ' + copy.takeaway + '\n\n' + question,
        headings: details ? context + ', ' + heading : context + ', ' + copy.takeaway,
        seoTitle: title.slice(0, 60),
        description: intro.slice(0, 155),
      }
    }
  }
  return result
}
