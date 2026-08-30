export function getApiBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_WEB_API_URL;

  if (!configuredUrl) {
    throw new Error('VITE_WEB_API_URL must be configured.');
  }

  return configuredUrl.replace(/\/$/, '');
}
