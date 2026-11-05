import axios from 'axios';

// Central API base URL - customizable via env, fallback to current hostname:8000
const host = window.location.hostname;
export const API_BASE = import.meta.env.VITE_API_BASE_URL || `http://${host}:8000`;

// Axios instance with auth token auto-attached
const api = axios.create({ baseURL: API_BASE });

// Attach JWT token to every request if available
api.interceptors.request.use((config) => {
  try {
    const userData = localStorage.getItem('smartedu_user');
    if (userData) {
      const user = JSON.parse(userData);
      if (user.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
      }
    }
  } catch {
    // ignore parse errors
  }
  return config;
});

// Handle 401 globally — auto-logout if token expired
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // Token expired or invalid - clear session
      const detail = err.response?.data?.detail;
      // Only auto-logout for token errors, not wrong password
      if (detail && (detail.includes('expired') || detail.includes('credentials'))) {
        localStorage.removeItem('smartedu_user');
        localStorage.removeItem('smartedu_last_role');
        window.location.reload();
      }
    }
    return Promise.reject(err);
  }
);

export default api;
