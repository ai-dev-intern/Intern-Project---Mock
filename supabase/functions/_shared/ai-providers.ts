export type Provider = 'groq' | 'gemini'
export type AIRequest = { system: string; prompt: string; maxOutput: number }
type ProviderConfig = { key?: string; model: string }
type ProviderResult =
  | { kind: 'success'; text: string; tokens: number | null }
  | { kind: 'retry'; tokens: number | null; retryAfter?: number }
  | { kind: 'rejected'; tokens: number | null }

const defaults = { groq: 'openai/gpt-oss-20b', gemini: 'gemini-3.5-flash-lite' }
const timeoutMs = 8000

export function retryAfterSeconds(header: string | null, now = Date.now()) {
  if (!header) return undefined
  const value = /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - now) / 1000
  return Number.isFinite(value) ? Math.min(2147483647, Math.max(1, Math.ceil(value))) : undefined
}

function tokenCount(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 8000
    ? value
    : null
}

export function createProviderClient(
  settings: Record<Provider, ProviderConfig>,
  send: typeof fetch = fetch,
) {
  return async (provider: Provider, request: AIRequest): Promise<ProviderResult> => {
    const { key, model: configuredModel } = settings[provider]
    const model = configuredModel || defaults[provider]
    if (!key) return { kind: 'retry', tokens: 0 }
    const { system, prompt, maxOutput } = request
    const groq = provider === 'groq'
    try {
      const response = await send(
        groq
          ? 'https://api.groq.com/openai/v1/chat/completions'
          : 'https://generativelanguage.googleapis.com/v1beta/models/' +
              encodeURIComponent(model) +
              ':generateContent',
        {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs),
          headers: groq
            ? { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }
            : { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(
            groq
              ? {
                  model,
                  messages: [
                    { role: 'system', content: system },
                    { role: 'user', content: prompt },
                  ],
                  max_completion_tokens: maxOutput,
                  temperature: 0.4,
                  ...(model.startsWith('openai/gpt-oss-') ? { reasoning_effort: 'low' } : {}),
                }
              : {
                  systemInstruction: { parts: [{ text: system }] },
                  contents: [{ role: 'user', parts: [{ text: prompt }] }],
                  generationConfig: {
                    maxOutputTokens: maxOutput,
                    temperature: 0.4,
                    ...(model === defaults.gemini
                      ? { thinkingConfig: { thinkingLevel: 'MINIMAL' } }
                      : {}),
                  },
                },
          ),
        },
      )
      if (!response.ok) {
        const retryable =
          [401, 403, 404, 408, 429].includes(response.status) || response.status >= 500
        const retryAfter = retryAfterSeconds(response.headers.get('Retry-After'))
        void response.body?.cancel().catch(() => undefined)
        return retryable
          ? {
              kind: 'retry',
              tokens: response.status === 408 || response.status >= 500 ? null : 0,
              retryAfter,
            }
          : { kind: 'rejected', tokens: 0 }
      }

      const result = await response.json()
      const tokens = tokenCount(
        groq ? result.usage?.total_tokens : result.usageMetadata?.totalTokenCount,
      )
      const reason = result.candidates?.[0]?.finishReason
      if (
        result.choices?.[0]?.finish_reason === 'content_filter' ||
        result.promptFeedback?.blockReason ||
        ['SAFETY', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII', 'RECITATION'].includes(reason)
      )
        return { kind: 'rejected', tokens }
      const text: unknown = groq
        ? result.choices?.[0]?.message?.content
        : result.candidates?.[0]?.content?.parts
            ?.map((part: { text?: string; thought?: boolean }) =>
              part.thought ? '' : (part.text ?? ''),
            )
            .join('')
      return typeof text === 'string' && text.trim()
        ? { kind: 'success', text: text.trim(), tokens }
        : { kind: 'retry', tokens }
    } catch {
      return { kind: 'retry', tokens: null }
    }
  }
}
