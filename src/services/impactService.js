import { apiRequest } from './apiClient.js';

export function getImpactStats() {
  return apiRequest('/impact/stats');
}
