import { ServiceError, type DescriptionRequest } from '@/services/api/contracts'
import type { Platform } from '@/types/content'

export function descriptionField(platform: Platform) {
  return platform === 'blog' ? 'description' : 'body'
}

export function descriptionTemplate({ draft, platform, action = 'generate' }: DescriptionRequest) {
  const version = draft.versions[platform]
  const existing = version[descriptionField(platform)].trim()
  if (action === 'refine') {
    if (!existing)
      throw new ServiceError(
        400,
        'Enter a description for the selected platform before refining it.',
      )
    return existing.replace(/[\t ]+/g, ' ')
  }
  const source = [
    draft.idea,
    version.title,
    version.hook,
    version.intro,
    version.body,
    existing,
    version.link,
  ].find((value) => value.trim())
  if (!source)
    throw new ServiceError(400, 'Add an idea or draft content before generating a description.')
  return source.trim().replace(/\s+/g, ' ').slice(0, 155).trimEnd()
}
