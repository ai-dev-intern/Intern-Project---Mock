import { admin } from './supabase.ts'
import { helpSystemPrompt, isFaqQuestion } from './faq.ts'

const MODEL = 'openai/gpt-oss-20b'
const MAX_OUTPUT_TOKENS = 420

type UsageKind = 'generation' | 'help'

async function askGroq(
  userId: string,
  kind: UsageKind,
  system: string,
  prompt: string,
  maxOutput = MAX_OUTPUT_TOKENS,
) {
  const apiKey = Deno.env.get('GROQ_API_KEY')
  if (!apiKey) throw Object.assign(new Error('Groq is not configured for this project.'), { status: 503 })
  if (prompt.length > 5000) throw Object.assign(new Error('The request is too long.'), { status: 413 })
  const estimatedTokens = system.length + prompt.length + maxOutput
  const { data: usageDate, error: reserveError } = await admin.rpc('reserve_ai_usage', {
    p_user_id: userId,
    p_kind: kind,
    p_estimated_tokens: estimatedTokens,
  })
  if (reserveError) {
    const limited = reserveError.code === 'P0001'
    throw Object.assign(
      new Error(limited ? reserveError.message : 'Could not reserve AI usage. Try again shortly.'),
      { status: limited ? 429 : 503 },
    )
  }
  let actualTokens = 0
  try {
    let response: Response
    try {
      response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(20000),
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: prompt },
          ],
          max_completion_tokens: maxOutput,
          temperature: 0.5,
        }),
      })
    } catch {
      throw Object.assign(new Error('Could not reach Groq. Try again shortly.'), { status: 503 })
    }
    if (!response.ok) {
      const retryAfter = response.headers.get('Retry-After')
      if (response.status === 429)
        throw Object.assign(new Error('Groq is rate limited. Try again in a moment.'), {
          status: 429,
          retryAfter: retryAfter ?? '10',
        })
      if (response.status >= 500)
        throw Object.assign(new Error('Groq is temporarily unavailable.'), { status: 503 })
      throw Object.assign(new Error('Groq rejected the request.'), { status: 502 })
    }
    const result = await response.json()
    actualTokens = Number(result.usage?.total_tokens)
    if (!Number.isFinite(actualTokens) || actualTokens < 0 || actualTokens > 6000)
      actualTokens = estimatedTokens
    const content = result.choices?.[0]?.message?.content
    if (typeof content !== 'string' || !content.trim())
      throw Object.assign(new Error('Groq returned an empty response.'), { status: 502 })
    return content.trim().slice(0, 1500)
  } finally {
    const { error } = await admin.rpc('reconcile_ai_usage', {
      p_user_id: userId,
      p_usage_date: usageDate,
      p_estimated_tokens: estimatedTokens,
      p_actual_tokens: actualTokens,
    })
    if (error) console.error('AI usage reconciliation failed:', error.message)
  }
}

export function generateDescription(userId: string, platform: string, draft: Record<string, unknown>) {
  const idea = typeof draft.idea === 'string' ? draft.idea.slice(0, 3000) : ''
  const versions = draft.versions && typeof draft.versions === 'object'
    ? draft.versions as Record<string, Record<string, unknown>>
    : {}
  const current = versions[platform] ?? {}
  const context = ['title', 'hook', 'body', 'intro', 'description']
    .map((key) => `${key}: ${String(current[key] ?? '').slice(0, 1000)}`)
    .join('\n')
  if (!idea.trim()) throw Object.assign(new Error('Enter an idea before generating a description.'), { status: 400 })
  if (!['linkedin', 'reddit', 'blog'].includes(platform))
    throw Object.assign(new Error('Unsupported publishing destination.'), { status: 400 })
  return askGroq(
    userId,
    'generation',
    'Write a concise, accurate, editable description for the selected platform. Use only the supplied draft facts; do not invent facts. Return only the description, with no labels or quotation marks.',
    `Platform: ${platform}\nDraft idea:\n${idea}\nCurrent draft:\n${context}`,
    240,
  )
}

export function answerHelp(userId: string, message: string) {
  if (!message.trim() || message.length > 500)
    throw Object.assign(new Error('Enter a question of 1–500 characters.'), { status: 400 })
  if (!isFaqQuestion(message)) return reserveFallbackHelpQuota(userId)
  return askGroq(userId, 'help', helpSystemPrompt, message, 180)
}

async function reserveFallbackHelpQuota(userId: string) {
  const { data: usageDate, error } = await admin.rpc('reserve_ai_usage', {
    p_user_id: userId,
    p_kind: 'help',
    p_estimated_tokens: 1,
  })
  if (error) {
    const limited = error.code === 'P0001'
    throw Object.assign(
      new Error(limited ? error.message : 'Could not reserve AI usage. Try again shortly.'),
      { status: limited ? 429 : 503 },
    )
  }
  const { error: reconcileError } = await admin.rpc('reconcile_ai_usage', {
    p_user_id: userId,
    p_usage_date: usageDate,
    p_estimated_tokens: 1,
    p_actual_tokens: 0,
  })
  if (reconcileError) console.error('Help usage reconciliation failed:', reconcileError.message)
  return "I don't have an answer for that in the ContentStudio help guide."
}
