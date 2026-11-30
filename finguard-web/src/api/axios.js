import axios from 'axios';

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const productionApiMissing = import.meta.env.PROD && !apiBaseUrl;

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (productionApiMissing) {
    return Promise.reject(new Error('The production API is not configured. Set VITE_API_URL to the Render API origin in Vercel and rebuild.'));
  }
  const token = localStorage.getItem('finguard_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const errorCode = error.response?.data?.error;

    if (status === 403 && errorCode === 'PASSWORD_CHANGE_REQUIRED') {
      window.location.href = '/change-password';
    } else if (status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('finguard_token');
      localStorage.removeItem('finguard_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
