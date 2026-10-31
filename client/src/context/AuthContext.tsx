import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, MobilityProfileType } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<User>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    mobilityProfile?: MobilityProfileType;
    bio?: string;
  }) => Promise<User>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => Promise<User>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('accessverse_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('accessverse_token');
      if (storedToken) {
        try {
          const data = await authApi.getMe();
          setUser(data.user);
        } catch (err) {
          console.warn('Session expired or invalid token:', err);
          localStorage.removeItem('accessverse_token');
          setToken(null);
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, pass: string) => {
    const data = await authApi.login({ email, password: pass });
    localStorage.setItem('accessverse_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (userData: {
    name: string;
    email: string;
    password: string;
    mobilityProfile?: MobilityProfileType;
    bio?: string;
  }) => {
    const data = await authApi.register(userData);
    localStorage.setItem('accessverse_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('accessverse_token');
    setToken(null);
    setUser(null);
  };

  const updateUser = async (updates: Partial<User>) => {
    const data = await authApi.updateProfile(updates);
    setUser(data.user);
    return data.user;
  };

  const refreshUser = async () => {
    if (token) {
      try {
        const data = await authApi.getMe();
        setUser(data.user);
      } catch (e) {
        console.error(e);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

