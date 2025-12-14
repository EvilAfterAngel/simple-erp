// context/PermissionContext.tsx - FINAL CORRECTED VERSION
"use client";

import { createContext, useContext, useMemo, ReactNode } from 'react';
import { useAuth } from './AuthContext';
// Import your main User type and the specific Group type if it's defined elsewhere
import { User } from '@/types/user'; 
import { GroupWithFullPermissions } from "@/types/groupsAndpermissions";

// Define the shape of the data this context will provide
interface PermissionContextType {
  user: User | null;
  permissions: Set<string>;
  allowedRoutes: string[];
  isLoading: boolean;
  isSuperuser: boolean;
  can: (permissionCodename: string) => boolean;
  hasAccess: (pathname: string) => boolean;
  getAllowedRoutes: () => string[];
}

const PermissionContext = createContext<PermissionContextType | undefined>(undefined);

const pathMatchesPattern = (path: string, pattern: string): boolean => {
  if (pattern === '*') return true;
  if (pattern.endsWith('/*')) {
    const basePattern = pattern.slice(0, -1);
    return path.startsWith(basePattern);
  }
  return path === pattern;
};

export const PermissionProvider = ({ children }: { children: ReactNode }) => {
  const { user, loading: authLoading } = useAuth();

  // Process component permissions from the user object
  const permissions = useMemo(() => {
    // Ensure user and user.groups exist
    if (!user || !user.groups) {
      return new Set<string>();
    }

    // Your User type allows `groups` to be `number[]` or `Group[]`.
    // We must handle the case where it's just an array of numbers (IDs).
    // In that case, we can't get permissions from it.
    if (user.groups.length > 0 && typeof user.groups[0] === 'number') {
      console.warn("User groups are represented by IDs, cannot extract permissions.");
      return new Set<string>();
    }

    // Now we can safely cast and process the groups
    const userGroups = user.groups as GroupWithFullPermissions[];
    return new Set(userGroups.flatMap(g => g.permissions?.map(p => p.codename) || []));
  }, [user]);

  // Process route permissions from the user object
  const allowedRoutes = useMemo(() => {
    // The 'allowedRoutes' array is now directly on the user object
    if (!user || !user.allowedRoutes) {
      return [];
    }
    return user.allowedRoutes;
  }, [user]);

  const isSuperuser = user?.is_superuser || false;

  const can = (permissionCodename: string): boolean => {
    if (authLoading) return false; // Use the loading state from AuthContext
    if (isSuperuser) return true;
    return permissions.has(permissionCodename);
  };
  
  const hasAccess = (pathname: string): boolean => {
    if (authLoading) return false; // Use the loading state from AuthContext
    if (isSuperuser) return true;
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
    isLoading: authLoading, // Pass through the loading state from AuthContext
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