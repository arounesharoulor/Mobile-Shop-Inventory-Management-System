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

export const extractErrorMessage = (err) => {
  return (
    err?.response?.data?.message ||
    err?.message ||
    'Something went wrong. Please try again.'
  );
};

export default apiClient;
