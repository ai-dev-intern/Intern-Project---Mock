import { config } from '@/app/config'
import { createGatewayAdapter } from '@/services/api/http'
import { createMockAdapter } from '@/services/mock/adapter'
import { createRepository, memoryStorage } from '@/services/mock/repository'
import { useDeveloper } from '@/stores/developer'

export const repository = createRepository(
  typeof localStorage === 'undefined' ? memoryStorage() : localStorage,
)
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
