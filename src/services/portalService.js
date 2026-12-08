import { apiRequest } from './apiClient.js';

export function getCoordinatorDashboard() {
  return apiRequest('/coordinator/dashboard');
}

export async function getDepartmentConversation(requestId) {
  const result = await apiRequest(`/coordinator/requests/${encodeURIComponent(requestId)}/messages`);
  return result;
}

export async function reviewDepartmentMentor(mentorId, decision) {
  const result = await apiRequest(`/coordinator/mentors/${encodeURIComponent(mentorId)}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ decision }),
  });
  return result.review;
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