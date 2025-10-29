'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { match } from 'path-to-regexp'; 
import { getMyUIPermissions } from '@/app/Settings/access_control/actions/ACactions'; 

interface PermissionContextType {
  isLoading: boolean;
  isSuperuser: boolean;
  hasAccess: (route: string) => boolean;
  getAllowedRoutes: () => string[];
  refetch: () => void;
}

const PermissionContext = createContext<PermissionContextType | undefined>(undefined);

export const PermissionProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSuperuser, setIsSuperuser] = useState(false);
  const [allowedPatterns, setAllowedPatterns] = useState<string[]>([]);

  const fetchPermissions = useCallback(async () => {
    setIsLoading(true);
    try {
      const permissions = await getMyUIPermissions();
      
      setIsSuperuser(permissions.is_superuser);

      if (permissions.is_superuser) {
        setAllowedPatterns(['/*']);
      } else {
        setAllowedPatterns(permissions.allowed_routes || []);
      }

    } catch (error) {
      console.error("Failed to fetch user permissions:", error);
      setIsSuperuser(false);
      setAllowedPatterns([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const hasAccess = (route: string): boolean => {
  if (isLoading) return false;
  if (isSuperuser) return true;
  for (const pattern of allowedPatterns) {
    const matcher = match(pattern, { decode: decodeURIComponent });
    const matchResult = matcher(route);

    if (matchResult) {
      return true;
    }
  }
  return false;
};

  // New function to get all allowed routes
  const getAllowedRoutes = (): string[] => {
    return allowedPatterns;
  };

  const value = {
    isLoading,
    isSuperuser,
    hasAccess,
    getAllowedRoutes,
    refetch: fetchPermissions,
  };

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
};

export const usePermissions = (): PermissionContextType => {
  const context = useContext(PermissionContext);
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionProvider');
  }
  return context;
};