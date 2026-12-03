import { apiRequest } from './apiClient.js';

export async function getCurrentUser() {
  const { user } = await apiRequest('/auth/me');
  return user;
}

export async function login(credentials) {
  const { user } = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  return user;
}

export function requestPasswordReset(email) {
  return apiRequest('/auth/password-reset/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function verifyPasswordResetOtp({ email, otp }) {
  return apiRequest('/auth/password-reset/verify', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });
}

export function completePasswordReset({ resetToken, password, confirmPassword }) {
  return apiRequest('/auth/password-reset/complete', {
    method: 'POST',
    body: JSON.stringify({ resetToken, password, confirmPassword }),
  });
}

export function logout() {
  return apiRequest('/auth/logout', { method: 'POST' });
}
