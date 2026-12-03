import { apiRequest } from './apiClient.js';

export async function getConversation(requestId) {
  const result = await apiRequest(`/communication/requests/${encodeURIComponent(requestId)}/messages`);
  return result.messages;
}

export async function sendConversationMessage(requestId, body) {
  const result = await apiRequest(`/communication/requests/${encodeURIComponent(requestId)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
  return result.message;
}

export async function getNotifications() {
  return apiRequest('/communication/notifications');
}

export async function markNotificationRead(notificationId) {
  return apiRequest(`/communication/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
  });
}
