import { AIError, createAIService, type AIStore } from './ai.ts'
import { createProviderClient, type Provider } from './ai-providers.ts'
import { admin } from './supabase.ts'

const settings = {
  groq: { key: Deno.env.get('GROQ_API_KEY'), model: Deno.env.get('GROQ_MODEL') ?? '' },
  gemini: { key: Deno.env.get('GEMINI_API_KEY'), model: Deno.env.get('GEMINI_MODEL') ?? '' },
}

function limit(provider: Provider, metric: 'REQUEST' | 'TOKEN', fallback: number) {
  const value = Number(Deno.env.get(provider.toUpperCase() + '_DAILY_' + metric + '_LIMIT'))
  return Number.isInteger(value) && value > 0 && value <= 2147483647 ? value : fallback
}

async function rpc<T>(name: string, args: Record<string, unknown> = {}, quota = false): Promise<T> {
  const { data, error } = await admin.rpc(name, args).abortSignal(AbortSignal.timeout(3000))
  if (error) {
    if (quota && error.code === 'P0001') throw new AIError(429, error.message)
    throw new AIError(
      503,
      'ContentStudio could not check AI availability. Please try again shortly.',
    )
  }
  return data as T
}

async function account(name: string, args: Record<string, unknown>) {
  try {
    await rpc(name, args)
  } catch {
    console.error('ContentStudio AI accounting failed:', name)
  }
}

const store: AIStore = {
  reserveRequest: (userId, kind, estimate) =>
    rpc(
      'reserve_ai_usage',
      { p_user_id: userId, p_kind: kind, p_estimated_tokens: estimate },
      true,
    ),
  reconcileRequest: (userId, date, estimate, actual) =>
    account('reconcile_ai_usage', {
      p_user_id: userId,
      p_usage_date: date,
      p_estimated_tokens: estimate,
      p_actual_tokens: actual,
    }),
  acquireGroq: () => rpc('acquire_groq_attempt'),
  finishGroq: (lease, outcome, seconds) =>
    account('finish_groq_attempt', {
      p_generation: lease.generation,
      p_probe: lease.probe,
      p_outcome: outcome,
      p_retry_seconds: seconds,
    }),
  reserveProvider: (provider, estimate) =>
    rpc('reserve_ai_provider', {
      p_provider: provider,
      p_estimated: estimate,
      p_request_limit: limit(provider, 'REQUEST', 1000),
      p_token_limit: limit(provider, 'TOKEN', 150000),
    }),
  reconcileProvider: (id, actual) =>
    account('reconcile_ai_provider', { p_attempt: id, p_actual: actual }),
}

export const ai = createAIService(store, createProviderClient(settings), {
  groq: Boolean(settings.groq.key),
  gemini: Boolean(settings.gemini.key),
})
