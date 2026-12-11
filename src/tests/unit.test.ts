import { describe, expect, it } from 'vitest'
import { createDraft, emptyVersion } from '@/types/content'
import { characterCount, dayKey, exportText, slugify, wordCount } from '@/utils/content'
import { generateVersions } from '@/services/ai/generate'
import { assess } from '@/services/publishing/readiness'
import { transition } from '@/services/publishing/transitions'
import { createRepository, memoryStorage } from '@/services/mock/repository'
import { sampleData } from '@/mocks/seed'
import { activitySeries } from '@/features/analytics/series'

it('keeps activity buckets in order across a month boundary', () => {
  const today = new Date(2025, 11, 8, 12)
  const publication = {
    id: 'published',
    platform: 'linkedin' as const,
    title: 'Release notes',
    status: 'Published' as const,
    date: new Date(2025, 11, 2, 10).toISOString(),
    accountId: 'demo',
    engagement: 0,
  }
  const bucket = activitySeries([publication], 30, today)[7]
  expect(bucket).toEqual({
    label: new Date(2025, 11, 2).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    count: 1,
  })
})

describe('content transformation', () => {
  it('builds independent platform drafts from supplied facts', () => {
    const idea = 'I wrote a build script. It removed a manual copy step.'
    const draft = createDraft(idea)
    const output = generateVersions({
      idea,
      draft,
      targets: ['linkedin', 'reddit', 'blog'],
      revision: 0,
    })
    expect(output.linkedin?.body).toContain('manual copy step')
    expect(output.reddit?.title).toMatch(/\?$/)
    expect(output.blog?.slug).toBe('i-wrote-a-build-script')
    expect(output.blog?.body).toContain('## Lessons')
    expect(draft.versions.linkedin.body).toBe('')
  })
  it('uses interview facts and keeps the original wording', () => {
    const draft = createDraft('I wrote a script')
    draft.settings.linkedin.language = 'Spanish'
    const output = generateVersions({
      idea: draft.idea,
      draft,
      targets: ['linkedin'],
      revision: 0,
      interview: { accomplishment: 'I wrote a script', challenges: 'File names varied' },
    })
    expect(output.linkedin?.body).toBe('I wrote a script\n\nFile names varied')
    expect(output.linkedin?.cta).toBe('¿Qué te ha funcionado?')
    expect(output.reddit).toBeUndefined()
  })
})
describe('text and platform validation', () => {
  it('counts Unicode characters and whitespace-separated words', () => {
    expect(characterCount('A😀B')).toBe(3)
    expect(wordCount('   one\n two\t three ')).toBe(3)
    expect(wordCount('')).toBe(0)
    expect(slugify(' À Practical Post! ')).toBe('a-practical-post')
    expect(dayKey(new Date(2025, 1, 9, 23))).toBe('2025-02-09')
    expect(exportText('linkedin', { ...emptyVersion, hook: 'First', body: 'Second' })).toBe(
      'First\n\nSecond',
    )
  })
  it('flags a long LinkedIn post, an invalid Reddit link, and a malformed blog slug', () => {
    expect(
      assess('linkedin', { ...emptyVersion, body: 'A'.repeat(101) }, 100).checks.find(
        (item) => item.label === 'LinkedIn character limit',
      )?.ok,
    ).toBe(false)
    expect(
      assess(
        'reddit',
        { ...emptyVersion, title: 'Example', postType: 'link', link: 'javascript:example' },
        100,
      ).checks[0].ok,
    ).toBe(false)
    expect(
      assess(
        'blog',
        { ...emptyVersion, title: 'Example', body: 'Example', slug: 'Not Allowed' },
        100,
      ).checks.find((item) => item.label === 'Article slug')?.ok,
    ).toBe(false)
  })
  it('separates deterministic checks from assessment suggestions', () => {
    const result = assess(
      'linkedin',
      { ...emptyVersion, hook: 'A launch', body: 'This is guaranteed to help.' },
      3000,
    )
    expect(result.score).toBeGreaterThan(0)
    expect(result.assessment.some((value) => value.includes('Verify'))).toBe(true)
    expect(result.checks.find((item) => item.label === 'Audience identified')?.ok).toBe(false)
  })
})
describe('persistence and transitions', () => {
  it('restores saved drafts through a fresh repository', () => {
    const storage = memoryStorage()
    const repository = createRepository(storage)
    const draft = createDraft('Stored idea')
    repository.save({ ...sampleData(), drafts: [draft] })
    expect(createRepository(storage).read().drafts).toEqual([draft])
  })
  it('allows scheduled cancellation and retry from failure', () => {
    expect(transition('Scheduled', 'Cancelled')).toBe('Cancelled')
    expect(transition('Failed', 'Published')).toBe('Published')
    expect(() => transition('Published', 'Failed')).toThrow()
  })
})
