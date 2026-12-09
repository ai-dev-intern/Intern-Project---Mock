const headers = {
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-worker-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
}

export function corsHeaders(origin: string | null) {
  const allowedOrigins = (Deno.env.get('APP_ORIGIN') ?? 'http://localhost:5173')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  return {
    ...headers,
    'Access-Control-Allow-Origin': origin && allowedOrigins.includes(origin) ? origin : 'null',
  }
}

export function jsonResponse(
  body: unknown,
  status = 200,
  origin: string | null = null,
  extraHeaders: Record<string, string> = {},
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
  })
}
