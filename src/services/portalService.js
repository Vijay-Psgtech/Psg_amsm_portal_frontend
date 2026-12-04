import { apiRequest } from './apiClient.js';

export function getCoordinatorDashboard() {
  return apiRequest('/coordinator/dashboard');
}

export function reviewMentorRecommendation(mentorId, decision) {
  return apiRequest(`/coordinator/mentors/${encodeURIComponent(mentorId)}/recommendation`, {
    method: 'PATCH',
    body: JSON.stringify({ decision }),
  });
}

export async function createIndustryProblem(problem) {
  const result = await apiRequest('/industry-problems', {
    method: 'POST',
    body: JSON.stringify(problem),
  });
  return result.problem;
}

export async function updateIndustryProblem(problemId, problem) {
  const result = await apiRequest(`/industry-problems/${encodeURIComponent(problemId)}`, {
    method: 'PATCH',
    body: JSON.stringify(problem),
  });
  return result.problem;
}

export async function setIndustryProblemStatus(problemId, status) {
  const result = await apiRequest(`/industry-problems/${encodeURIComponent(problemId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return result.problem;
}