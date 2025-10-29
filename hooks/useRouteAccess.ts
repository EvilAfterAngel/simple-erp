'use client';

import { usePermissions } from '@/context/PermissionContext';
import { useRouter } from 'next/navigation';

export const useRouteAccess = () => {
  const { hasAccess, getAllowedRoutes, isSuperuser } = usePermissions();
  const router = useRouter();

  const navigateTo = (route: string) => {
    if (isSuperuser || hasAccess(route)) {
      router.push(route);
    } else {
      console.warn(`Access denied to ${route}. Redirecting to /v1/`);
      router.replace('/v1/');
    }
  };

  const getDefaultRoute = (): string => {
    const allowedRoutes = getAllowedRoutes();
    return allowedRoutes.length > 0 ? allowedRoutes[0] : '/v1/';
  };

  const canAccessRoutes = (routes: string[]): boolean => {
    return routes.some(route => hasAccess(route));
  };

  return {
    navigateTo,
    getDefaultRoute,
    canAccessRoutes,
    hasAccess,
    isSuperuser
  };
};