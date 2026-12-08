import { API_BASE_URL, apiRequest } from './apiClient.js';

export function getPrincipalDashboard() {
  return apiRequest('/principal/dashboard');
}

export async function setProfileValidationMode(mode) {
  const result = await apiRequest('/principal/profile-validation-mode', {
    method: 'PATCH',
    body: JSON.stringify({ mode }),
  });
  return result.mode;
}

export function reviewMentor(mentorId, decision, message = '') {
  return apiRequest(`/principal/mentors/${encodeURIComponent(mentorId)}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ decision, message }),
  });
}

export function getMentorResumeUrl(mentorId) {
  return `${API_BASE_URL}/principal/mentors/${encodeURIComponent(mentorId)}/resume`;
}