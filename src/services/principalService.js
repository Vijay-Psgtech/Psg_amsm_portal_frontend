import { API_BASE_URL, apiRequest } from './apiClient.js';

export function getPrincipalDashboard() {
  return apiRequest('/principal/dashboard');
}

export function reviewMentor(mentorId, decision) {
  return apiRequest(`/principal/mentors/${encodeURIComponent(mentorId)}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ decision }),
  });
}

export function getMentorResumeUrl(mentorId) {
  return `${API_BASE_URL}/principal/mentors/${encodeURIComponent(mentorId)}/resume`;
<<<<<<< HEAD
}
=======
}
>>>>>>> origin/vijay
