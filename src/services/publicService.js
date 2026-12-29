import { apiRequest } from './apiClient.js';

export function getPublicMasterOptions(type) {
  return apiRequest(`/master-data/${type}`);
}
