import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor to attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('studypilot_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Optional auto-logout on unauthorized
      console.warn('Session expired or unauthorized');
    }
    return Promise.reject(error);
  }
);

// Auth Services
export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  demoLogin: () => api.post('/auth/demo-login'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
};

// Subject & Topic Services
export const subjectService = {
  list: () => api.get('/subjects'),
  get: (id) => api.get(`/subjects/${id}`),
  create: (data) => api.post('/subjects', data),
  update: (id, data) => api.put(`/subjects/${id}`, data),
  delete: (id) => api.delete(`/subjects/${id}`),
  updateTopic: (subjectId, topicId, data) => api.patch(`/subjects/${subjectId}/topics/${topicId}`, data),
};

// Schedule & Calendar Services
export const scheduleService = {
  getSchedule: (params) => api.get('/schedule', { params }),
  generatePlan: (data) => api.post('/schedule/generate', data),
  reschedule: (data = {}) => api.post('/schedule/reschedule', data),
  updateSession: (sessionId, data) => api.patch(`/schedule/sessions/${sessionId}`, data),
};

// AI Tools Services
export const aiService = {
  generateQuiz: (data) => api.post('/ai/quiz/generate', data),
  submitQuiz: (data) => api.post('/ai/quiz/submit', data),
  getQuizHistory: () => api.get('/ai/quiz/history'),
  summarizeNotes: (data) => api.post('/ai/notes/summarize', data),
  getNotesHistory: () => api.get('/ai/notes/history'),
  chat: (data) => api.post('/ai/chat', data),
};

// Analytics Services
export const analyticsService = {
  getOverview: () => api.get('/analytics/overview'),
  logPomodoro: (data) => api.post('/analytics/pomodoro/log', data),
};

export default api;
