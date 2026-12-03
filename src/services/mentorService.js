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

export function scheduleMentorSession(session) {
  return apiRequest('/mentor/sessions/schedule', {
    method: 'POST',
    body: JSON.stringify(session),
  });
}

export function cancelMentorSession(sessionNumber, note = '') {
  return apiRequest(`/mentor/sessions/${sessionNumber}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify({ note }),
  });
}

export function recordMentorSession(sessionNumber, attendedRequestIds) {
  return apiRequest('/mentor/sessions', {
    method: 'POST',
    body: JSON.stringify({ sessionNumber, attendedRequestIds }),
  });
}

export function saveMenteeAssessment(requestId, assessment) {
  return apiRequest(`/mentor/requests/${encodeURIComponent(requestId)}/assessment`, {
    method: 'PUT',
    body: JSON.stringify(assessment),
  });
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
