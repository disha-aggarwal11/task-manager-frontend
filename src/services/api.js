import axios from 'axios';
import { clearSession, setStoredUser } from '../utils/storage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
});

const clearAuthHeader = () => {
  delete api.defaults.headers.common.Authorization;
};

export { clearAuthHeader };

const PUBLIC_AUTH_ROUTES = [
  '/auth/login',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh-token',
  '/auth/logout',
];

const isPublicAuthUrl = (url = '') =>
  PUBLIC_AUTH_ROUTES.some((route) => url.includes(route));

// Attach Authorization header only to protected routes
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token && !isPublicAuthUrl(config.url)) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (config.headers) {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const forceLogoutRedirect = () => {
  clearAuthHeader();
  clearSession();
  if (
    window.location.pathname !== '/login' &&
    window.location.pathname !== '/signup' &&
    window.location.pathname !== '/oauth-success'
  ) {
    window.location.href = '/login';
  }
};

// Handle token refresh on 401 responses without hanging queued callers
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isPublicAuthUrl(originalRequest.url)
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await api.post('/auth/refresh-token');
        const newToken = response.data?.accessToken || response.data?.token;

        if (!newToken) {
          throw new Error('Refresh response did not include an access token.');
        }

        localStorage.setItem('token', newToken);
        if (response.data?.user) {
          setStoredUser(response.data.user);
        }
        originalRequest.headers.Authorization = `Bearer ${newToken}`;

        processQueue(null, newToken);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        forceLogoutRedirect();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
