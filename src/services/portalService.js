import { apiRequest } from './apiClient.js';

export function getCoordinatorDashboard() {
  return apiRequest('/coordinator/dashboard');
}

export async function createIndustryProblem(problem) {
  const result = await apiRequest('/industry-problems', {
    method: 'POST',
    body: JSON.stringify(problem),
  });
  return result.problem;
}