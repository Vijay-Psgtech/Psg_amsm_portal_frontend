import { apiRequest } from './apiClient.js';

export function getMentorDashboard() {
  return apiRequest('/mentor/dashboard');
}

export function respondToMentorRequest(requestId, status) {
  return apiRequest(`/mentor/requests/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function updateMenteeProgress(requestId, progressStep) {
  return apiRequest(`/mentor/requests/${encodeURIComponent(requestId)}/progress`, {
    method: 'PATCH',
    body: JSON.stringify({ progressStep }),
  });
}

export function recordMentorSession() {
  return apiRequest('/mentor/sessions', { method: 'POST' });
}

export function saveMentorFeedback(sessionNumber, feedback) {
  return apiRequest('/mentor/sessions/feedback', {
    method: 'PUT',
    body: JSON.stringify({ sessionNumber, feedback }),
  });
}

export async function suggestIndustryProblem(problem) {
  const result = await apiRequest('/mentor/problems', {
    method: 'POST',
    body: JSON.stringify(problem),
  });
  return result.problem;
}
