import { version } from '../../package.json'

const env = import.meta.env
export const config = {
  name: env.VITE_APP_NAME || 'ContentStudio',
  mode: env.VITE_APP_MODE || env.MODE,
  mock: env.VITE_ENABLE_MOCK_API !== 'false',
  devtools: env.DEV && env.VITE_ENABLE_DEVTOOLS !== 'false',
  backendUrl: env.VITE_API_BASE_URL || 'http://localhost:3000',
  version,
}
