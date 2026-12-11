import { config } from '@/app/config'
import { createGatewayAdapter } from '@/services/api/http'
import { createMockAdapter } from '@/services/mock/adapter'
import { createRepository, memoryStorage } from '@/services/mock/repository'
import { useDeveloper } from '@/stores/developer'
import { accountStorageScope, auth } from './auth'

const storage = typeof localStorage === 'undefined' ? memoryStorage() : localStorage
function repositoryKey(key: string) {
  if (config.mock) return key
  const session = auth.current
  return key + '.' + (session ? accountStorageScope(session) : 'signed-out')
}

export const repository = createRepository({
  getItem: (key) => storage.getItem(repositoryKey(key)),
  setItem: (key, value) => storage.setItem(repositoryKey(key), value),
})
export const services = config.mock
  ? createMockAdapter(
      repository,
      config.devtools
        ? {
            scenario: () => useDeveloper.getState().scenario,
            record: (log) => useDeveloper.getState().record(log),
          }
        : {},
    )
  : createGatewayAdapter(
      config.backendUrl ||
        (config.supabaseUrl ? config.supabaseUrl.replace(/\/$/, '') + '/functions/v1/api' : ''),
      config.supabaseAnonKey,
    )
