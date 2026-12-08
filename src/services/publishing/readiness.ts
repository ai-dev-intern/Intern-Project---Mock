import type { Platform, Readiness, Version } from '@/types/content'
import { characterCount, exportText, wordCount } from '@/utils/content'

export function assess(
  platform: Platform,
  version: Version,
  limit: number,
  audience = '',
): Readiness {
  const text = exportText(platform, version)
  let validLink = false
  try {
    validLink = ['http:', 'https:'].includes(new URL(version.link).protocol)
  } catch {
    /* Optional URL */
  }
  const minimum =
    platform === 'reddit' && version.postType === 'link'
      ? !!version.title.trim() && validLink
      : !!version.body.trim() && (platform === 'linkedin' || !!version.title.trim())
  const checks: Readiness['checks'] = [
    {
      label: 'Required content',
      ok: minimum,
      blocking: true,
      detail:
        platform === 'reddit' && version.postType === 'link'
          ? 'Add a title and a valid HTTP or HTTPS link.'
          : 'Add the required title and body for this platform.',
    },
    {
      label: 'Readable paragraphs',
      ok: !text.split('\n').some((line) => wordCount(line) > 75),
      detail: 'Break long paragraphs into blocks of fewer than 75 words.',
    },
    {
      label: 'Opening hook',
      ok: !!(platform === 'linkedin' ? version.hook : version.title).trim(),
      detail: 'Open with a specific title or first line.',
    },
    {
      label: 'Audience identified',
      ok: !!audience.trim(),
      detail: 'Name a target audience in generation preferences.',
    },
    {
      label: 'Call to action',
      ok: !!version.cta.trim() || text.includes('?'),
      detail: 'End with a focused question or next step.',
    },
  ]
  if (platform === 'linkedin')
    checks.push({
      label: 'LinkedIn character limit',
      ok: characterCount(text) <= limit,
      blocking: true,
      detail: 'Shorten the post to ' + limit + ' characters.',
    })
  if (platform === 'reddit') {
    checks.push(
      {
        label: 'Community selected',
        ok: !!version.community,
        blocking: true,
        detail: 'Choose a subreddit.',
      },
      {
        label: 'Title length',
        ok: characterCount(version.title) <= 300,
        blocking: true,
        detail: 'Keep the title within 300 characters.',
      },
      {
        label: 'Promotional wording',
        ok: !/buy now|use my code|sign up now/i.test(text),
        detail: 'Review self-promotion against the example community rules.',
      },
    )
  }
  if (platform === 'blog') {
    checks.push(
      {
        label: 'Article slug',
        ok: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(version.slug),
        blocking: true,
        detail: 'Use a lowercase URL slug with hyphens between words.',
      },
      {
        label: 'SEO metadata',
        ok:
          !!version.seoTitle &&
          version.seoTitle.length <= 60 &&
          !!version.description &&
          version.description.length <= 160,
        detail: 'Add an SEO title of up to 60 characters and a description of up to 160.',
      },
    )
  }
  const assessment = [
    wordCount(text) < 30
      ? 'Add a concrete example or a little more context for clarity.'
      : 'Check that each paragraph supports one clear takeaway.',
    /\b\d+(?:\.\d+)?\s*%|\balways\b|\bguaranteed\b/i.test(text)
      ? 'Verify numerical or absolute claims against your source.'
      : 'Review claims against your notes before publishing.',
    audience
      ? 'Check whether your examples and vocabulary fit ' + audience + '.'
      : 'Give the intended reader enough context to see why the post matters.',
  ]
  return {
    score: Math.round((100 * checks.filter((item) => item.ok).length) / checks.length),
    checks,
    assessment,
  }
}
