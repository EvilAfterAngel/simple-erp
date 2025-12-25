// context/PermissionContext.tsx

"use client";

import { createContext, useContext, useMemo, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { User } from '@/types/user'; 
// Removed GroupWithFullPermissions import as we rely on user.allowedRoutes from AuthContext now.

interface PermissionContextType {
  user: User | null;
  permissions: Set<string>;
  allowedRoutes: string[];
  // THIS IS THE FIX: Use 'isLoading' instead of 'loading' to match implementation below
  isLoading: boolean; 
  isSuperuser: boolean;
  can: (permissionCodename: string) => boolean;
  hasAccess: (pathname: string) => boolean;
  getAllowedRoutes: () => string[];
}

const PermissionContext = createContext<PermissionContextType | undefined>(undefined);

/**
 * Robust path matching helper function that handles exact matches and wildcards.
 */
const pathMatchesPattern = (path: string, pattern: string): boolean => {
  // 1. Exact Match (e.g., /user-profile or /Inventory/supplier)
  if (path === pattern) {
      return true;
  }

  // 2. Wildcard Suffix Match (Handles patterns ending in '/*')
  if (pattern.endsWith('/*')) {
    const basePattern = pattern.slice(0, -2); 
    
    // Ensure path starts with the base pattern followed by a slash, or is exactly the base pattern.
    const requiredStart = basePattern.endsWith('/') ? basePattern : basePattern + '/';
    
    return path.startsWith(requiredStart);
  }
  
  // 3. Prefix Match (Handles cases where pattern is shorter than path, e.g., pattern="/Inventory" matching path="/Inventory/supplier")
  if (path.startsWith(pattern) && path.length > pattern.length) {
      // Ensure the path continues beyond the pattern boundary with a slash (standard URL structure)
      if (path[pattern.length] === '/') {
          return true;
      }
  }

  return false;
};

export const PermissionProvider = ({ children }: { children: ReactNode }) => {
  // Use AuthContext to get the user object which already contains 'allowedRoutes'
  const { user, loading: authLoading } = useAuth();

  // permissions set derived from user.groups structure (kept for generality if you define permissions separately from allowedRoutes)
  const permissions = useMemo(() => {
    if (!user || !user.groups) {
      return new Set<string>();
    }
    // Assuming groups structure is now { name: string, permissions: [{ codename: string }] } as per your AuthContext fix
    const userGroups = user.groups as any[]; // Cast to any if the exact GroupWithFullPermissions type isn't available here
    
    return new Set(userGroups.flatMap(g => g.permissions?.map((p: { codename: any; }) => p.codename) || []));
  }, [user]);

  const allowedRoutes = useMemo(() => {
    if (!user || !user.allowedRoutes) {
      return [];
    }
    return user.allowedRoutes;
  }, [user]);

  const isSuperuser = user?.is_superuser || false;

  const can = (permissionCodename: string): boolean => {
    if (authLoading) return false; 
    if (isSuperuser) return true;
    // If granular permissions are defined, check them
    return permissions.has(permissionCodename);
  };
  
  const hasAccess = (pathname: string): boolean => {
    if (authLoading) return false; 
    if (isSuperuser) return true;
    
    // Check against routes derived from UI rules (used by middleware, but available client-side)
    return allowedRoutes.some(pattern => pathMatchesPattern(pathname, pattern));
  };
  
  const getAllowedRoutes = (): string[] => {
    if (isSuperuser) return ['*'];
    return allowedRoutes;
  };
  
  const value = {
    user,
    permissions,
    allowedRoutes,
    isLoading: authLoading,
    isSuperuser,
    can,
    hasAccess,
    getAllowedRoutes,
  };

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
};

export const usePermissions = () => {
  const context = useContext(PermissionContext);
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionProvider');
  }
  return context;
};