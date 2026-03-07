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

// Map HTTP methods to frontend actions (based on your backend GROUP_PERMISSIONS)
// Remove 'as const' or handle the readonly properly
export const ACTION_GROUP_MAP = {
  view: ['User', 'Manager', 'Admin'],      // GET
  create: ['User', 'Manager', 'Admin'],    // POST
  edit: ['Manager', 'Admin'],              // PATCH
  delete: ['Admin'],                        // DELETE
  export: ['Manager', 'Admin'],            // Extended action (requires GET + business logic)
};

export type ActionType = keyof typeof ACTION_GROUP_MAP;

interface AuthContextProps {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAndRefreshToken: () => Promise<boolean>;
  // New group-based methods
  userGroups: string[];
  hasGroup: (groupName: string) => boolean;
  hasAnyGroup: (groupNames: string[]) => boolean;
  can: (action: ActionType) => boolean; // Updated to use action type
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userGroups, setUserGroups] = useState<string[]>([]); // Store group names instead of permissions
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Helper to extract group names from user data
  const extractGroups = useCallback((userData: User): string[] => {
    return userData.groups?.map(group => group.name) || [];
  }, []);

  const logout = useCallback(async () => {
    try {
      await authLogout();
      setUser(null);
      setUserGroups([]);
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
      return !!newTokens;
    } catch (error) {
      await logout();
      return false;
    }
  }, [logout]);

  const loadUserFromCookies = useCallback(async () => {
    setLoading(true);
    try {
      const [userData, allRules] = await Promise.all([getUser(), getUIRules()]);

      if (userData && allRules) {
        // 1. Extract group names
        const groups = extractGroups(userData);
        setUserGroups(groups);

        // 2. Map UI Rules
        const userDepartment = userData.department?.department_name;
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
        setUserGroups([]);
      }
    } catch (error) {
      console.error('Error loading user session:', error);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, [extractGroups]);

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
      throw new Error('Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Check if user has a specific group
  const hasGroup = useCallback((groupName: string): boolean => {
    return userGroups.includes(groupName);
  }, [userGroups]);

  // Check if user has any of the specified groups
  const hasAnyGroup = useCallback((groupNames: string[]): boolean => {
    return groupNames.some(group => userGroups.includes(group));
  }, [userGroups]);

  // Updated can function - checks if user can perform an action based on their groups
  const can = useCallback((action: ActionType): boolean => {
    if (loading) return false;
    if (user?.is_superuser) return true;

    const allowedGroups = ACTION_GROUP_MAP[action];
    // allowedGroups is already string[], no need for type assertion
    return hasAnyGroup(allowedGroups);
  }, [user, loading, hasAnyGroup]);

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      loading, 
      login, 
      logout, 
      verifyAndRefreshToken,
      userGroups,
      hasGroup,
      hasAnyGroup,
      can 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};