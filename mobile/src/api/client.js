import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LIVE_API_URL =
  'https://mobile-shop-inventory-management-system.onrender.com/api';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || LIVE_API_URL;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const wakeUpServer = () => {
  apiClient.get('/health').catch(() => {});
};

let onUnauthorizedHandler = null;

export const setUnauthorizedHandler = (fn) => {
  onUnauthorizedHandler = fn;
};

apiClient.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('erp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const status = error?.response?.status;
    const reqUrl = config?.url || '';

    // Retry transient Render cold-start / 502 / 503 / 504 / network errors up to 10 times (~40s)
    const isTransient =
      status === 502 ||
      status === 503 ||
      status === 504 ||
      error?.code === 'ECONNABORTED' ||
      !error?.response;

    if (config && isTransient && (config._retryCount || 0) < 10) {
      config._retryCount = (config._retryCount || 0) + 1;
      await new Promise((resolve) => setTimeout(resolve, 4000));
      return apiClient(config);
    }

    if (status === 401 && !reqUrl.includes('/auth/login') && !reqUrl.includes('/auth/register')) {
      await AsyncStorage.removeItem('erp_token');
      await AsyncStorage.removeItem('erp_user');
      if (onUnauthorizedHandler) {
        onUnauthorizedHandler();
      }
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (err) => {
  return (
    err?.response?.data?.message ||
    err?.message ||
    'Something went wrong. Please try again.'
  );
};

export default apiClient;
