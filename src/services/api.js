import axios from 'axios';

const API_BASE_URL = 'http://localhost:5001/api/';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (credentials) => api.post('auth/login', credentials),
  register: (userData) => api.post('auth/register', userData),
  logout: () => api.post('auth/logout'),
  getProfile: () => api.get('auth/profile'),
  updateProfile: (userData) => api.put('auth/profile', userData),
  updatePassword: (passwordData) => api.put('auth/update-password', passwordData),
};

export const notificationAPI = {
  getNotifications: () => api.get('notifications'),
  markAsRead: (id) => api.put(`notifications/${id}/read`),
  markAllAsRead: () => api.put('notifications/read-all'),
  deleteNotification: (id) => api.delete(`notifications/${id}`),
};

export const adminAPI = {
  getMetrics: () => api.get('admin/metrics'),
  getRecentSubmissions: () => api.get('admin/recent-submissions'),
  getAttendance: () => api.get('admin/attendance'),
  getReportSummary: () => api.get('admin/reports/summary'),
  getReportsList: (type) => api.get('admin/reports/list', { params: { type } }),
  verifySubmission: (id, data) => api.post(`admin/submissions/${id}/verify`, data),
  getInterns: () => api.get('admin/interns'),
  createIntern: (internData) => api.post('admin/interns', internData),
  updateIntern: (id, internData) => api.put(`admin/interns/${id}`, internData),
  deleteIntern: (id) => api.delete(`admin/interns/${id}`),
  getMissingSubmissions: (type) => api.get('admin/reports/missing', { params: { type } }),
};

export const internAPI = {
  getAttendanceStatus: () => api.get('intern/attendance/status'),
  timeIn: () => api.post('intern/attendance/time-in'),
  timeOut: () => api.post('intern/attendance/time-out'),
  getMetrics: () => api.get('intern/metrics'),
  getAttendanceHistory: () => api.get('intern/attendance/history'),
  getMyTasks: () => api.get('intern/tasks'),
  submitTask: (taskId, submission) => api.post(`intern/tasks/${taskId}/submit`, submission),
  getMyProfile: () => api.get('intern/profile'),
  submitDailyReport: (formData) => api.post('intern/reports', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getReports: () => api.get('intern/reports'),
};
