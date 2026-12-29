import { API_BASE_URL, apiRequest } from './apiClient.js';

export function getAdminDashboard() {
  return apiRequest('/admin/dashboard');
}

export async function updateAdminProfile(profile) {
  const { user } = await apiRequest('/admin/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
  return user;
}

export function updateAdminPassword(passwords) {
  return apiRequest('/admin/profile/password', {
    method: 'PUT',
    body: JSON.stringify(passwords),
  });
}

export function getAdminReport(type, filters) {
  const params = new URLSearchParams(filters);
  return apiRequest(`/admin/reports/${type}?${params}`);
}

export function getAdminReportFilterOptions(type) {
  return apiRequest(`/admin/report-filters?type=${encodeURIComponent(type)}`);
}

export function getAdminReportRecord(type, id) {
  return apiRequest(`/admin/reports/${type}/${id}`);
}

export function listAdminMasters(type, filters = {}) {
  const params = new URLSearchParams(filters);
  return apiRequest(`/admin/masters/${type}?${params}`);
}

export function saveAdminMaster(type, item) {
  const method = item.id ? 'PUT' : 'POST';
  const path = item.id ? `/admin/masters/${type}/${item.id}` : `/admin/masters/${type}`;
  return apiRequest(path, { method, body: JSON.stringify(item) });
}

export function deleteAdminMaster(type, id) {
  return apiRequest(`/admin/masters/${type}/${id}`, { method: 'DELETE' });
}

export function listWebsiteContent() {
  return apiRequest('/admin/content');
}

export function saveWebsiteContent(item) {
  const method = item.id ? 'PUT' : 'POST';
  const path = item.id ? `/admin/content/${item.id}` : '/admin/content';
  return apiRequest(path, { method, body: JSON.stringify(item) });
}

export function deleteWebsiteContent(id) {
  return apiRequest(`/admin/content/${id}`, { method: 'DELETE' });
}

export async function downloadAdminReport(type, filters, format) {
  const params = new URLSearchParams({ ...filters, format });
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/admin/reports/${type}/export?${params}`, {
      credentials: 'include',
    });
  } catch {
    throw new Error('Unable to reach the server. Please try again.');
  }
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.message || 'The report could not be exported.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${type}-report.${format === 'xlsx' ? 'xlsx' : 'pdf'}`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
