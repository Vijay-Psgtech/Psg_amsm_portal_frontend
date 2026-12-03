import { apiRequest } from './apiClient.js';

export function getMentorDashboard() {
  return apiRequest('/mentor/dashboard');
}

export async function updateMentorRequest(requestId, status) {
  const result = await apiRequest(`/mentor/requests/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return result.request;
}

export async function updateMenteeProgress(menteeId, step) {
  const result = await apiRequest(`/mentor/mentees/${encodeURIComponent(menteeId)}/progress`, {
    method: 'PATCH',
    body: JSON.stringify({ step }),
  });
  return result.request;
}

export async function recordMenteeSession(menteeId, feedback) {
  const result = await apiRequest(`/mentor/mentees/${encodeURIComponent(menteeId)}/session`, {
    method: 'PATCH',
    body: JSON.stringify(feedback.trim() ? { feedback: feedback.trim() } : {}),
  });
  return result.request;
}

export function getCoordinatorDashboard() {
  return apiRequest('/coordinator/dashboard');
}

export async function createIndustryProblem(problem) {
  const result = await apiRequest('/industry-problems', {
    method: 'POST',
    body: JSON.stringify(problem),
  });
  return result.problem;
<<<<<<< HEAD
}
=======
}
>>>>>>> origin/vijay
