// context/AuthContext.tsx

'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  login as authLogin,
  logout as authLogout,
  getUser,
  getUIRules,
  verifyRefreshToken,
  refreshAccessToken,
} from '@/lib/auth';
import { User } from '@/types/user';

interface UiRule {
  group_name: string;
  department_name: string;
  route_patterns: string[];
}

interface AuthContextProps {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAndRefreshToken: () => Promise<boolean>;
  can: (permission: string) => boolean;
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
      const [userData, allRules] = await Promise.all([
        getUser(),
        getUIRules()
      ]);

      if (userData && allRules) {
        const userDepartment = userData.department?.department_name;
        
        // FIXED: Safely access the group name
        const firstGroup = userData.groups?.[0];
        const userGroup = (typeof firstGroup === 'object' && firstGroup !== null) ? firstGroup.name : undefined;

        const matchingRule = allRules.find(
          (rule: UiRule) => rule.department_name === userDepartment && rule.group_name === userGroup
        );

        const adaptedUser: User = {
          ...userData,
          allowedRoutes: matchingRule ? matchingRule.route_patterns : [],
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
      await authLogin(email, password);
      await loadUserFromCookies();
      router.push('/');
    } catch (error) {
      console.error('Login failed:', error);
      throw new Error('Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const can = useCallback((permission: string): boolean => {
    if (loading) return false;
    if (user?.is_superuser) return true;

    // FIXED: Safely access the group name
    const firstGroup = user?.groups?.[0];
    const groupName = (typeof firstGroup === 'object' && firstGroup !== null) ? firstGroup.name : undefined;

    const roles = {
        Admin: ['view', 'add', 'change', 'delete', 'approve', 'reject', 'review'],
        Manager: ['view', 'add', 'change', 'delete', 'approve', 'reject', 'review'],
        User: ['view', 'add'],
    };

    // Get the allowed actions for the user's group, or default to an empty array
    const allowedActions = roles[groupName as keyof typeof roles] || [];
    
    // Check if the permission string STARTS WITH any of the allowed actions.
    // This makes it very flexible. `can('approve_leaverequest')` will match 'approve'.
    // `can('view')` will match 'view'.
    return allowedActions.some(action => permission.startsWith(action));

}, [user, loading]);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, loading, login, logout, verifyAndRefreshToken, can }}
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