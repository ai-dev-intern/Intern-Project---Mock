import { version } from '../../package.json'

const env = import.meta.env
export const config = {
  name: env.VITE_APP_NAME || 'ContentStudio',
  mode: env.VITE_APP_MODE || env.MODE,
  mock: env.VITE_ENABLE_MOCK_API !== 'false',
  devtools: env.DEV && env.VITE_ENABLE_DEVTOOLS !== 'false',
  backendUrl: env.VITE_API_BASE_URL || '',
  supabaseUrl: env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY || '',
  authEnabled: env.VITE_ENABLE_MOCK_API === 'false',
  version,
}
