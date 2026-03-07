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
import { User, Permission } from '@/types/user';

interface UiRule {
  group_name: string;
  department_name: string;
  route_patterns: string[];
}

// Map HTTP methods to frontend actions
export const ACTION_GROUP_MAP = {
  view: ['User', 'Manager', 'Admin'],
  create: ['User', 'Manager', 'Admin'],
  add: ['User', 'Manager', 'Admin'],
  edit: ['Manager', 'Admin'],
  delete: ['Admin'],
  export: ['Manager', 'Admin'],
  change: ['Manager', 'Admin'],
  view_report: ['Manager', 'Admin'],
};

// Define specific permission types
export type PermissionType = 
  | 'view_centralcash'
  | 'view_centralcashdeposit'
  | 'view_centralcashwithdrawal'
  | 'create_centralcashdeposit'
  | 'create_centralcashwithdrawal'
  // Add more specific permissions as needed
  | string; // Allow any string for flexibility

export type ActionType = keyof typeof ACTION_GROUP_MAP;

interface AuthContextProps {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAndRefreshToken: () => Promise<boolean>;
  userGroups: string[];
  userPermissions: string[]; // Added this
  hasGroup: (groupName: string) => boolean;
  hasAnyGroup: (groupNames: string[]) => boolean;
  can: (action: ActionType | PermissionType) => boolean;
  hasPermission: (permission: PermissionType) => boolean;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userGroups, setUserGroups] = useState<string[]>([]);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Extract group names from user data
  const extractGroups = useCallback((userData: User): string[] => {
    return userData.groups?.map(group => group.name) || [];
  }, []);

  // Extract permissions from user's groups
  const extractPermissions = useCallback((userData: User): string[] => {
    if (!userData.groups) return [];
    
    // Get all permissions from all groups
    const permissions: string[] = [];
    userData.groups.forEach(group => {
      if (group.permissions) {
        group.permissions.forEach((permission: Permission) => {
          // You can store either the codename or full name
          permissions.push(permission.codename); // or permission.name
        });
      }
    });
    
    // Remove duplicates
    return [...new Set(permissions)];
  }, []);

  const logout = useCallback(async () => {
    try {
      await authLogout();
      setUser(null);
      setUserGroups([]);
      setUserPermissions([]);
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
        // Extract group names
        const groups = extractGroups(userData);
        setUserGroups(groups);
        
        // Extract permissions from groups
        const permissions = extractPermissions(userData);
        setUserPermissions(permissions);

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
        setUserPermissions([]);
      }
    } catch (error) {
      console.error('Error loading user session:', error);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, [extractGroups, extractPermissions]);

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

  const hasGroup = useCallback((groupName: string): boolean => {
    return userGroups.includes(groupName);
  }, [userGroups]);

  const hasAnyGroup = useCallback((groupNames: string[]): boolean => {
    return groupNames.some(group => userGroups.includes(group));
  }, [userGroups]);

  // Check for specific permission
  const hasPermission = useCallback((permission: PermissionType): boolean => {
    if (loading) return false;
    if (user?.is_superuser) return true;
    return userPermissions.includes(permission);
  }, [user, loading, userPermissions]);

  // Updated can function - handles both action types and specific permissions
  const can = useCallback((action: ActionType | PermissionType): boolean => {
    if (loading) return false;
    if (user?.is_superuser) return true;

    // Check if it's a specific permission (starts with 'view_', 'create_', etc.)
    if (typeof action === 'string' && (
        action.startsWith('view_') || 
        action.startsWith('create_') || 
        action.startsWith('edit_') || 
        action.startsWith('delete_')
    )) {
      return hasPermission(action);
    }

    // Otherwise, treat as generic action
    const allowedGroups = ACTION_GROUP_MAP[action as ActionType];
    if (!allowedGroups) return false;
    
    return hasAnyGroup(allowedGroups);
  }, [user, loading, hasAnyGroup, hasPermission]);

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      loading, 
      login, 
      logout, 
      verifyAndRefreshToken,
      userGroups,
      userPermissions, // Added this
      hasGroup,
      hasAnyGroup,
      can,
      hasPermission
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