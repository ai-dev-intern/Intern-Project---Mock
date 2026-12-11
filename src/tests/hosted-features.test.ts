import { describe, expect, it } from 'vitest'
import { getHelpAnswer } from '@/features/help/faq'
import { createDraft } from '@/types/content'
import { createMockAdapter } from '@/services/mock/adapter'
import { createRepository, memoryStorage } from '@/services/mock/repository'

describe('hosted feature fallbacks', () => {
  it('creates an editable platform description without Groq in demo mode', async () => {
    const services = createMockAdapter(createRepository(memoryStorage()), { delay: 0 })
    const draft = createDraft('We simplified weekly planning for the design team.')
    const { description } = await services.ai.generateDescription({ draft, platform: 'linkedin' })
    expect(description).toContain('simplified weekly planning')
    expect(description.length).toBeLessThanOrEqual(155)
  })

  it('answers FAQ topics and explicitly declines unrelated questions', () => {
    expect(getHelpAnswer('How can I cancel a schedule?')).toContain('cancel')
    expect(getHelpAnswer('Can you publish something for me?')).toContain('approval')
    expect(getHelpAnswer('What is the weather?')).toContain("I don’t have an answer")
  })

  it('keeps help answers limited to guide topics, not draft contents', async () => {
    const services = createMockAdapter(createRepository(memoryStorage()), { delay: 0 })
    const result = await services.help.ask('What happens to failed posts?')
    expect(result.answer).toContain('Publishing History')
    expect(result.answer).not.toContain('private')
  })
})
