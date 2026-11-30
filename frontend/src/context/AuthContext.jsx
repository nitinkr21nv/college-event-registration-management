import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    registeredEvents: 0,
    completedEvents: 0,
    learningHours: 0,
    certificates: 0,
    unreadNotifications: 0,
  });
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = api.getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await api.getMe();
      setUser(data.user);
      if (data.stats) setStats(data.stats);
      return data.user;
    } catch {
      api.setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (identifier, password) => {
    const data = await api.login({ identifier, password });
    api.setToken(data.token);
    setUser(data.user);
    if (data.stats) setStats(data.stats);
    return data;
  };

  const register = async (payload) => {
    const data = await api.register(payload);
    api.setToken(data.token);
    setUser(data.user);
    if (data.stats) setStats(data.stats);
    return data;
  };

  const logout = () => {
    api.setToken(null);
    setUser(null);
    setStats({
      registeredEvents: 0,
      completedEvents: 0,
      learningHours: 0,
      certificates: 0,
      unreadNotifications: 0,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        loading,
        login,
        register,
        logout,
        refreshMe,
        setUser,
        setStats,
      }}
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
