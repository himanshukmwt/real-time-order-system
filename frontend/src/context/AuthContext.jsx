import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import api, { setAccessToken, clearAccessToken } from '../api/axios';

const AuthContext = createContext(null);

export function getRoleHome(role) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'OWNER') return '/owner';
  return '/';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const isAuthenticated = !!user;

  useEffect(() => {
    const verifyAuth = async () => {
      try {
        const refreshRes = await axios.post('/api/auth/refresh', null, {
          withCredentials: true,
        });
        const newToken = refreshRes.data?.data?.accessToken;
        if (!newToken) {
          clearAccessToken();
          setUser(null);
          return;
        }

        setAccessToken(newToken);
        const { data } = await api.get('/auth/me');
        setUser(data.data.user);
      } catch {
        clearAccessToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifyAuth();
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { accessToken, user: loggedInUser } = data.data;

    setAccessToken(accessToken);
    setUser(loggedInUser);

    return data;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    return data;
  }, []);

  const registerOwner = useCallback(async ({ name, email, password, restaurantName, description }) => {
    const { data } = await api.post('/auth/register-owner', {
      name,
      email,
      password,
      restaurantName,
      description,
    });
    return data;
  }, []);

  const verifyOtp = useCallback(async ({ email, otp }) => {
    const { data } = await api.post('/auth/verify-otp', { email, otp });
    return data;
  }, []);

  const resendOtp = useCallback(async (email) => {
    const { data } = await api.post('/auth/resend-otp', { email });
    return data;
  }, []);

  const forgotPassword = useCallback(async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  }, []);

  const resetPassword = useCallback(async ({ email, otp, newPassword }) => {
    const { data } = await api.post('/auth/reset-password', { email, otp, newPassword });
    clearAccessToken();
    delete api.defaults.headers.common.Authorization;
    setUser(null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore errors — we clear local state regardless
    } finally {
      clearAccessToken();
      delete api.defaults.headers.common.Authorization;
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated,
      login,
      register,
      registerOwner,
      verifyOtp,
      resendOtp,
      forgotPassword,
      resetPassword,
      logout,
    }),
    [
      user,
      loading,
      isAuthenticated,
      login,
      register,
      registerOwner,
      verifyOtp,
      resendOtp,
      forgotPassword,
      resetPassword,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
