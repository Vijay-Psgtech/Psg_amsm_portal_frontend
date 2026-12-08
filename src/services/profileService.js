import { apiRequest } from './apiClient.js';

export async function getProfileValidationMode() {
  const result = await apiRequest('/auth/profile-validation-mode');
  return result.mode;
}

export function registerProfile({ role, profile, password }) {
  if (role === 'mentor' && typeof File !== 'undefined' && profile.resume instanceof File) {
    const formData = new FormData();
    const { resume, ...profileDetails } = profile;
    formData.append('role', role);
    formData.append('profile', JSON.stringify(profileDetails));
    formData.append('password', password);
    formData.append('resume', resume);
    return apiRequest('/auth/register', {
      method: 'POST',
      body: formData,
    });
  }

  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ role, profile, password }),
  });
}

export function updateProfile(role, profile) {
  if (role !== 'mentor') {
    return apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ profile }),
    });
  }

  const formData = new FormData();
  const { resume, ...profileDetails } = profile;
  formData.append('profile', JSON.stringify(profileDetails));
  if (typeof File !== 'undefined' && resume instanceof File) {
    formData.append('resume', resume);
  }
  return apiRequest('/auth/profile', {
    method: 'PUT',
    body: formData,
  });
}

export function updateMentorProfile(profile) {
  return updateProfile('mentor', profile);
}
