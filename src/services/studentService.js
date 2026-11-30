import { apiRequest } from './apiClient.js';

export function getStudentDashboard() {
  return apiRequest('/student/dashboard');
}

export async function createMentorRequest(request) {
  const result = await apiRequest('/student/requests', {
    method: 'POST',
    body: JSON.stringify(request),
  });
  return result.request;
}

export async function withdrawMentorRequest(requestId) {
  const result = await apiRequest(`/student/requests/${encodeURIComponent(requestId)}/withdraw`, {
    method: 'PATCH',
  });
  return result.request;
}
