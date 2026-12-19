// Central place for environment configuration.
const env = import.meta.env

export const config = {
  apiUrl: (env.VITE_API_URL || '').replace(/\/$/, ''),
  region: env.VITE_AWS_REGION || 'ap-south-1',
  userPoolId: env.VITE_COGNITO_USER_POOL_ID || '',
  clientId: env.VITE_COGNITO_CLIENT_ID || '',
}

// Mock mode = no AWS needed. Automatically on until the .env values are filled in.
export const useMockApi = env.VITE_USE_MOCK === 'true' || !config.apiUrl
export const useMockAuth = env.VITE_USE_MOCK === 'true' || !config.userPoolId || !config.clientId
