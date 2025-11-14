'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { usePermissions } from '@/context/PermissionContext';
import { useTheme } from 'next-themes';

// Base routes that are always accessible
const baseAllowedRoutes = ['/', '/unauthorized', '/login'];

export const RouteGuard = ({ children }: { children: React.ReactNode }) => {
  const { isLoading, hasAccess, isSuperuser, getAllowedRoutes } = usePermissions();
  const pathname = usePathname();
  const router = useRouter();
  const [debugInfo, setDebugInfo] = useState<string>('');
  const { theme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Ensure we only render after mounting to avoid theme mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isLoading) {
      setDebugInfo('Loading permissions...');
      return;
    }
    
    if (isSuperuser) {
      setDebugInfo('Superuser - access granted');
      return;
    }

    // Check if current route is allowed
    const canAccess = baseAllowedRoutes.includes(pathname) || hasAccess(pathname);
    

    // Handle route access based on version
    if (!canAccess) {
      // Determine appropriate redirect based on the route pattern
      let redirectPath = '/Sale/dashboard'; // default fallback
      
      if (pathname.startsWith('/Inventory/')) {
        // If trying to access v2 without permission, check if they have v1 access for similar route
        const v1Equivalent = pathname.replace('/Inventory/', '/Sale/');
        if (hasAccess(v1Equivalent)) {
          redirectPath = v1Equivalent;
        } else if (hasAccess('/Sale/dashboard')) {
          redirectPath = '/Sale/dashboard';
        } else {
          // Find first accessible route for the user
          const allowedRoutes = getAllowedRoutes();
          const firstAllowedRoute = allowedRoutes.find(route => 
            route.startsWith('/Sale/') || route.startsWith('/Inventory/')
          );
          redirectPath = firstAllowedRoute || '/unauthorized';
        }
      } else if (pathname.startsWith('/Sale/')) {
        // If trying to access v1 without permission, check if they have v2 access for similar route
        const v2Equivalent = pathname.replace('/Sale/', '/Inventory/');
        if (hasAccess(v2Equivalent)) {
          redirectPath = v2Equivalent;
        }
      }

      setDebugInfo(`Access denied to ${pathname}. Redirecting to ${redirectPath}`);
      console.log(`Access denied to ${pathname}. Redirecting to ${redirectPath}`);
      router.replace(redirectPath);
    } else {
      setDebugInfo(`Access granted to ${pathname}`);
    }

  }, [isLoading, pathname, hasAccess, router, isSuperuser, getAllowedRoutes]);

  // Show loading state with debug info
  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background z-50">
        <div className="text-center">
          <div className="text-lg font-medium">Loading Permissions...</div>
          <div className="text-sm text-muted-foreground mt-2">{debugInfo}</div>
        </div>
      </div>
    );
  }

  // Check access again for render
  if (!isSuperuser && !baseAllowedRoutes.includes(pathname) && !hasAccess(pathname)) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background z-50">
        <div className="text-center">
          <div className="text-lg font-medium">Redirecting...</div>
          <div className="text-sm text-muted-foreground mt-2">{debugInfo}</div>
          <div className="text-xs text-muted-foreground/70 mt-1">Path: {pathname}</div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};