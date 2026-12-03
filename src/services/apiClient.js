const defaultApiUrl = import.meta.env.DEV && typeof window !== 'undefined'
  ? `${window.location.protocol}//${window.location.hostname}:5000/api`
  : 'http://localhost:5000/api';
const configuredApiUrl = import.meta.env.VITE_API_URL || defaultApiUrl;
const localHostname = typeof window !== 'undefined' ? window.location.hostname : '';
const apiUrl = import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(localHostname)
  ? configuredApiUrl.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/])/i, `$1${localHostname}`)
  : configuredApiUrl;

export const API_BASE_URL = apiUrl.replace(/\/+$/, '');

export async function apiRequest(path, options = {}) {
  let response;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Unable to reach the server. Please try again.');
  }

  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.message || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }
  return result;
}