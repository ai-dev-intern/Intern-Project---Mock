import type { Platform, Version } from '@/types/content'

export const wordCount = (value: string) => value.trim().split(/\s+/u).filter(Boolean).length
export const characterCount = (value: string) => Array.from(value).length
export const slugify = (value: string) =>
  value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export function exportText(platform: Platform, version: Version) {
  if (platform === 'linkedin')
    return [version.hook, version.body, version.cta, version.tags].filter(Boolean).join('\n\n')
  if (platform === 'reddit')
    return [version.title, version.postType === 'link' ? version.link : version.body]
      .filter(Boolean)
      .join('\n\n')
  return [version.title, version.intro, version.body].filter(Boolean).join('\n\n')
}
export function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}
export function dayKey(value: Date) {
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0'),
  ].join('-')
}
