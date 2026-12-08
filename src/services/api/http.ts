import { ServiceError, type Services } from './contracts'

/** ContentStudio gateway contract. Postiz credentials and translation belong on the gateway. */
export function createGatewayAdapter(base: string): Services {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await fetch(base.replace(/\/$/, '') + path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).catch(() => {
      throw new ServiceError(503, 'Could not reach the configured ContentStudio gateway.')
    })
    if (!response.ok)
      throw new ServiceError(
        response.status,
        'The configured gateway could not complete the request.',
      )
    return response.status === 204 ? (undefined as T) : response.json()
  }
  const byId = (base: string, id: string) => base + '/' + encodeURIComponent(id)
  return {
    ai: { generate: (input) => request('POST', '/ai/generate', input) },
    content: { update: (draft) => request('PUT', byId('/content', draft.id), draft) },
    drafts: {
      list: () => request('GET', '/drafts'),
      save: (draft) => request('POST', '/drafts', draft),
      remove: (id) => request('DELETE', byId('/drafts', id)),
      duplicate: (id) => request('POST', byId('/drafts', id) + '/duplicate'),
    },
    platforms: {
      list: () => request('GET', '/platforms'),
      connect: (id) => request('POST', byId('/platforms', id) + '/connect'),
      disconnect: (id) => request('DELETE', byId('/platforms', id) + '/connection'),
    },
    publishing: {
      publish: (input) => request('POST', '/publishing', input),
      history: () => request('GET', '/publishing/history'),
      retry: (id) => request('POST', byId('/publishing', id) + '/retry'),
    },
    scheduling: {
      schedule: (input) => request('POST', '/scheduling', input),
      cancel: (id) => request('DELETE', byId('/scheduling', id)),
      async processDue() {
        /* The gateway owns scheduled execution. */
      },
    },
    analytics: { overview: () => request('GET', '/analytics') },
    readiness: {
      evaluate: (platform, version, limit, audience) =>
        request('POST', '/readiness', { platform, version, limit, audience }),
    },
  }
}
