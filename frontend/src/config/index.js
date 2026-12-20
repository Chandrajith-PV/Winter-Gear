// Central place for environment configuration.
const env = import.meta.env
const isProduction = env.PROD

export const config = {
  apiUrl: (env.VITE_API_URL || '').replace(/\/$/, ''),
  region: env.VITE_AWS_REGION || 'ap-southeast-2',
  userPoolId: env.VITE_COGNITO_USER_POOL_ID || '',
  clientId: env.VITE_COGNITO_CLIENT_ID || '',
}

// Mock mode is allowed only during local development.
export const useMockApi = !isProduction && (
  env.VITE_USE_MOCK === 'true' || !config.apiUrl
)

export const useMockAuth = !isProduction && (
  env.VITE_USE_MOCK === 'true' || !config.userPoolId || !config.clientId
)