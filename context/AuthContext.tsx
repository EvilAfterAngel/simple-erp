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

/**
 * UPDATED: Maps generic UI actions to your 3-level Hierarchy.
 * 'Admin' has been changed to 'Administrator' to match your Backend and JSON data.
 */
export const ACTION_GROUP_MAP = {
  view: ['User', 'Manager', 'Administrator'],
  create: ['User', 'Manager', 'Administrator'],
  add: ['User', 'Manager', 'Administrator'],
  edit: ['Manager', 'Administrator'],
  change: ['Manager', 'Administrator'],
  export: ['Manager', 'Administrator'],
  view_report: ['Manager', 'Administrator'],
  delete: ['Administrator'], // Only users in the 'Administrator' group can delete
};

export type ActionType = keyof typeof ACTION_GROUP_MAP;
export type PermissionCodename = string; 

interface AuthContextProps {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAndRefreshToken: () => Promise<boolean>;
  userGroups: string[];
  userPermissions: string[]; 
  hasGroup: (groupName: string) => boolean;
  hasAnyGroup: (groupNames: string[]) => boolean;
  can: (actionOrPermission: ActionType | PermissionCodename) => boolean;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userGroups, setUserGroups] = useState<string[]>([]);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  /**
   * Extracts group names and permission codenames from the nested User object structure.
   */
  const processUserData = useCallback((userData: User) => {
    // Correctly handle group objects: { id: number, name: string, permissions: [] }
    const groups = userData.groups?.map(g => (typeof g === 'string' ? g : g.name)) || [];
    const permissions = new Set<string>();
    
    userData.groups?.forEach(group => {
      if (typeof group !== 'string' && group.permissions) {
        group.permissions.forEach((p: Permission) => permissions.add(p.codename));
      }
    });

    return { groups, permissions: Array.from(permissions) };
  }, []);

  const logout = useCallback(async () => {
    try {
      await authLogout();
    } finally {
      setUser(null);
      setUserGroups([]);
      setUserPermissions([]);
      setIsAuthenticated(false);
      setLoading(false);
      router.push('/login');
    }
  }, [router]);

  /**
   * Loads user data and UI rules, handling the paginated 'results' format.
   */
  const loadUserSession = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Fetch the raw data
      const [userResponse, rulesResponse] = await Promise.all([getUser(), getUIRules()]);

      // 2. Cast to 'any' to avoid the "Property results does not exist" TS error
      // This allows us to check for the paginated structure at runtime.
      const uRes = userResponse as any;
      const rRes = rulesResponse as any;

      // 3. Extract the actual data from the wrapper
      // If the API returns { count, results: [...] }, grab results[0]. Otherwise use as-is.
      const userData = uRes?.results ? uRes.results[0] : uRes;
      
      // If the API returns { count, results: [...] }, grab the array. Otherwise use as-is.
      const allRules = rRes?.results ? rRes.results : rRes;

      if (userData) {
        // Now process the extracted single user object
        const { groups, permissions } = processUserData(userData);
        setUserGroups(groups);
        setUserPermissions(permissions);

        const userDept = userData.department?.department_name;
        
        // Find matching UI access rules based on extracted allRules array
        const matchingRule = Array.isArray(allRules) 
          ? allRules.find((rule: UiRule) => rule.department_name === userDept && groups.includes(rule.group_name))
          : null;

        setUser({
          ...userData,
          allowedRoutes: matchingRule ? matchingRule.route_patterns : [],
        });
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Auth Initialization Error:', error);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, [processUserData]);

  useEffect(() => {
    loadUserSession();
  }, [loadUserSession]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      await authLogin(email, password);
      await loadUserSession();
      router.push('/');
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const verifyAndRefreshToken = useCallback(async () => {
    try {
      const isValid = await verifyRefreshToken();
      if (!isValid) {
        await logout();
        return false;
      }
      return !!(await refreshAccessToken());
    } catch {
      await logout();
      return false;
    }
  }, [logout]);

  const hasGroup = useCallback((name: string) => userGroups.includes(name), [userGroups]);
  const hasAnyGroup = useCallback((names: string[]) => names.some(name => userGroups.includes(name)), [userGroups]);

  /**
   * Authorization Engine
   * 1. Superusers bypass all checks.
   * 2. Checks if the user has a specific Django Permission codename (e.g., 'add_invoice').
   * 3. Checks if the user belongs to a group mapped to a generic action (e.g., 'delete').
   */
  const can = useCallback((target: ActionType | PermissionCodename): boolean => {
    if (loading || !isAuthenticated) return false;
    
    // Superuser God Mode
    if (user?.is_superuser) return true;

    // Direct Permission Check (Django Codenames)
    if (userPermissions.includes(target)) return true;

    // Role-Based Group Check (ACTION_GROUP_MAP)
    const requiredGroups = ACTION_GROUP_MAP[target as ActionType];
    if (requiredGroups) return hasAnyGroup(requiredGroups);

    return false;
  }, [user, loading, isAuthenticated, userPermissions, hasAnyGroup]);

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      loading, 
      login, 
      logout, 
      verifyAndRefreshToken,
      userGroups,
      userPermissions,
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