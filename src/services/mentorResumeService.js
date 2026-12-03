import { apiRequest } from './apiClient.js';

export function submitMentorResume({ email, password, resume }) {
  const formData = new FormData();
  formData.append('email', email);
  formData.append('password', password);
  formData.append('resume', resume);
  return apiRequest('/auth/mentor-resume', {
    method: 'POST',
    body: formData,
  });
<<<<<<< HEAD
}
=======
}
>>>>>>> origin/vijay
