// context/AuthContext.tsx - FINAL CORRECTED VERSION

'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  login as authLogin,
  logout as authLogout,
  getUser,
  getUIRulesForUser,
  verifyRefreshToken,
  refreshAccessToken,
} from '@/lib/auth';
import { User } from '@/types/user';

interface AuthContextProps {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAndRefreshToken: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const logout = useCallback(async () => {
    try {
      await authLogout();
      setUser(null);
      setIsAuthenticated(false);
      router.push('/login');
    } catch (error) {
      console.error('Error during logout:', error);
    }
  }, [router]);

  const verifyAndRefreshToken = useCallback(async () => {
    try {
      const isRefreshTokenValid = await verifyRefreshToken();
      if (!isRefreshTokenValid) {
        await logout();
        return false;
      }

      const newTokens = await refreshAccessToken();
      if (newTokens) {
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error verifying or refreshing token:', error);
      await logout();
      return false;
    }
  }, [logout]);

  const loadUserFromCookies = useCallback(async () => {
    setLoading(true);
    try {
      const [userData, uiRoutes] = await Promise.all([
        getUser(),
        getUIRulesForUser()
      ]);

      if (userData) {
        // Data Normalization (ensuring arrays are present if missing)
        const adaptedUser: User = {
          ...userData,
          id: userData.id, 
          // FIX: Ensure groups is always an array to match the User type flexibility
          groups: userData.groups || [], 
          allowedRoutes: uiRoutes,
        };

        setUser(adaptedUser);
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
        setUser(null);
      }
    } catch (error) {
      console.error('Error loading user session:', error);
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUserFromCookies();
  }, [loadUserFromCookies]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await authLogin(email, password);
      if (response.user) {
        const uiRoutes = await getUIRulesForUser();

        // Data Normalization
        const adaptedUser: User = {
          ...response.user,
          id: response.user.id,
          groups: response.user.groups || [], // FIX: Normalize groups here too
          allowedRoutes: uiRoutes,
        };
        setUser(adaptedUser);
        setIsAuthenticated(true);
      }

      router.push('/');
    } catch (error) { // FIX: Corrected catch block syntax
      console.error('Login failed:', error);
      throw new Error('Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, loading, login, logout, verifyAndRefreshToken }}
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