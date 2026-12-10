import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient, { setUnauthorizedHandler, wakeUpServer } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    wakeUpServer();
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
    const loadSession = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('erp_token');
        const storedUser = await AsyncStorage.getItem('erp_user');
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (err) {
        console.error('Failed to restore session:', err);
      } finally {
        setLoading(false);
      }
    };
    loadSession();
  }, []);

  const login = async (email, password) => {
    const res = await apiClient.post('/auth/login', { email, password });
    const { token: newToken, user: userData } = res.data;
    await AsyncStorage.setItem('erp_token', newToken);
    await AsyncStorage.setItem('erp_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const register = async (payload) => {
    const res = await apiClient.post('/auth/register', payload);
    const { token: newToken, user: userData } = res.data;
    await AsyncStorage.setItem('erp_token', newToken);
    await AsyncStorage.setItem('erp_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const logout = async () => {
    await AsyncStorage.removeItem('erp_token');
    await AsyncStorage.removeItem('erp_user');
    setToken(null);
    setUser(null);
  };

  const isAdmin = user?.role === 'admin';
  const isEmployee = user?.role === 'employee';

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout, isAdmin, isEmployee }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
