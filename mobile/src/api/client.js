import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LIVE_API_URL =
  'https://mobile-shop-inventory-management-system.onrender.com/api';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || LIVE_API_URL;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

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
    const status = error?.response?.status;
    const reqUrl = error?.config?.url || '';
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
