// components/app-sidebar.tsx

'use client';

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { usePathname } from 'next/navigation';
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";
import { Skeleton } from "./ui/skeleton";
import { OrganizationSwitcher } from "./OrganizationSwitcher";
import { useAuth, ActionType, PermissionCodename } from "@/context/AuthContext";
import { FULL_NAV_ITEMS, NavItem, DepartmentAccess } from "@/lib/nav-config";
import { getPublicOrganization } from "@/app/(protected)/Settings/organization/actions/organization";

/**
 * Standardized Route Matching Logic
 * Matches the logic in middleware.ts - handles trailing slashes
 */
const isPathAllowed = (path: string, patterns: string[]): boolean => {
  // Normalize path by removing trailing slash for comparison
  const normalizedPath = path.replace(/\/$/, '');

  return patterns.some((pattern) => {
    // Normalize pattern by removing trailing slash
    const normalizedPattern = pattern.replace(/\/$/, '');

    const regexSource = normalizedPattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&') // Escape special chars
      .replace(/\*/g, '.*')               // Convert * to .*
      .replace(/\\\[[^/]+\\\]/g, '[^/]+'); // Handle [id] segments

    const regex = new RegExp(`^${regexSource}$`, 'i');
    return regex.test(normalizedPath);
  });
};

/**
 * Check if user has access to this nav item based on department
 */
const hasDepartmentAccess = (
  itemDepartments: DepartmentAccess[],
  userDepartment: string | undefined,
  isSuperuser: boolean
): boolean => {
  if (isSuperuser) return true;
  if (!userDepartment) return false;

  // Check if departments array includes '*' (all departments) or user's department
  return itemDepartments.includes('*') || itemDepartments.includes(userDepartment as any);
};

const filterNavItemsByAccess = (
  items: NavItem[],
  allowedRoutes: string[],
  isSuperuser: boolean,
  userDepartment: string | undefined,
  can: (permission: ActionType | PermissionCodename) => boolean,
  pathname: string
): NavItem[] => {
  return items
    .map((item): NavItem | null => {
      // 1. Check Department Access
      if (!hasDepartmentAccess(item.departments, userDepartment, isSuperuser)) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`[Sidebar] Department access denied for: ${item.title}`, {
            userDepartment,
            requiredDepartments: item.departments
          });
        }
        return null;
      }

      // 2. Check Granular Permission for the category (if defined)
      if (item.permission && !can(item.permission)) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`[Sidebar] Permission denied for: ${item.title}`, {
            requiredPermission: item.permission
          });
        }
        return null;
      }

      let visibleSubItems: NavItem['items'] = undefined;

      if (item.items) {
        visibleSubItems = item.items
          .filter(subItem => {
            // Check route access
            const routeAllowed = isSuperuser || isPathAllowed(subItem.url, allowedRoutes);

            // Check granular permission for sub-items
            const permAllowed = subItem.permission ? can(subItem.permission) : true;

            // Debug logging in development
            if (process.env.NODE_ENV === 'development' && !routeAllowed) {
              console.log(`[Sidebar] Route not allowed for sub-item: ${subItem.title} (${subItem.url})`, {
                allowedRoutes: allowedRoutes.map((p: string) => p.replace(/\/$/, ''))
              });
            }

            return routeAllowed && permAllowed;
          })
          .map(subItem => ({
            ...subItem,
            isActive: pathname.startsWith(subItem.url),
          }));
      }

      // Check if the parent link itself is allowed by route
      const isDirectLinkAccessible = isSuperuser || isPathAllowed(item.url, allowedRoutes);
      const hasVisibleChildren = visibleSubItems && visibleSubItems.length > 0;

      // Debug logging for parent items
      if (process.env.NODE_ENV === 'development' && !isDirectLinkAccessible && !hasVisibleChildren) {
        console.log(`[Sidebar] Parent item route not allowed: ${item.title} (${item.url})`, {
          allowedRoutes: allowedRoutes.map((p: string) => p.replace(/\/$/, ''))
        });
      }

      // Only show the category if the user can visit the URL OR has children they can see
      if (isDirectLinkAccessible || hasVisibleChildren) {
        const isActive = pathname === item.url || (visibleSubItems && visibleSubItems.some(sub => sub.isActive));
        return {
          ...item,
          isActive: !!isActive,
          items: visibleSubItems,
        };
      }
      return null;
    })
    .filter((item): item is NavItem => item !== null);
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, loading: authLoading, can, userGroups } = useAuth();
  const pathname = usePathname();
  const [organization, setOrganization] = useState<any>(null);
  const [orgLoading, setOrgLoading] = useState(true);

  const isSuperuser = user?.is_superuser || false;
  const allowedRoutes = (user as any)?.allowedRoutes || [];
  const userDepartment = user?.department?.department_name;

  // Debug logging
  if (process.env.NODE_ENV === 'development') {
    console.log('[Sidebar] User Department:', userDepartment);
    console.log('[Sidebar] User Groups:', userGroups);
    console.log('[Sidebar] Allowed routes:', allowedRoutes.map((r: string) => r.replace(/\/$/, '')));
    console.log('[Sidebar] Current path:', pathname);
    console.log('[Sidebar] Is superuser:', isSuperuser);
  }

  useEffect(() => {
    const fetchOrganization = async () => {
      try {
        const activeOrg = await getPublicOrganization();
        setOrganization(activeOrg);
      } catch (error) {
        console.error("Failed to fetch organization:", error);
      } finally {
        setOrgLoading(false);
      }
    };
    fetchOrganization();
  }, []);

  const isLoading = authLoading || orgLoading;

  const filteredNavItems = useMemo(() => {
    const filtered = filterNavItemsByAccess(
      FULL_NAV_ITEMS,
      allowedRoutes,
      isSuperuser,
      userDepartment,
      can,
      pathname
    );

    if (process.env.NODE_ENV === 'development') {
      console.log('[Sidebar] Filtered nav items count:', filtered.length);
      console.log('[Sidebar] Filtered nav items:', filtered.map(item => item.title));
    }

    return filtered;
  }, [isSuperuser, pathname, allowedRoutes, can, userDepartment]);

  return (
    <Sidebar collapsible="icon" variant="floating" className="border-r border-border" {...props}>
      <SidebarHeader className="p-2">
        <OrganizationSwitcher organization={organization} isLoading={isLoading} />
      </SidebarHeader>
      <SidebarContent className="pt-2">
        {isLoading ? (
          <div className="space-y-2 px-3">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-8 w-full rounded-md" />)}
          </div>
        ) : (
          <NavMain items={filteredNavItems} />
        )}
      </SidebarContent>
      <SidebarFooter className="border-t border-border pt-2">
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}