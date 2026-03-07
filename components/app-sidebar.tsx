'use client';

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { usePathname } from 'next/navigation';
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";
import { Skeleton } from "./ui/skeleton";
import { OrganizationSwitcher } from "./OrganizationSwitcher";
import { useAuth } from "@/context/AuthContext";
import { FULL_NAV_ITEMS, NavItem } from "@/lib/nav-config";
import { getPublicOrganization } from "@/app/(protected)/Settings/organization/actions/organization";
import { ActionType } from "@/context/AuthContext"; // 👈 Import ActionType

// UPDATED HELPER: Now properly typed
const filterNavItemsByRouteAccess = (
  items: NavItem[],
  hasAccess: (url: string) => boolean,
  can: (permission: ActionType) => boolean, // 👈 Change from string to ActionType
  pathname: string
): NavItem[] => {
  return items
    .map((item): NavItem | null => {
      // 1. Check permissions for the main category
      if (item.permission && !can(item.permission as ActionType)) return null; // 👈 Add type assertion

      let visibleSubItems: NavItem['items'] = undefined;
      if (item.items) {
        visibleSubItems = item.items
          .filter(subItem => {
            // Check both route access AND granular Django permission for sub-items
            const routeAllowed = hasAccess(subItem.url);
            const permAllowed = subItem.permission ? can(subItem.permission as ActionType) : true; // 👈 Add type assertion
            return routeAllowed && permAllowed;
          })
          .map(subItem => ({
            ...subItem,
            isActive: pathname.startsWith(subItem.url),
          }));
      }

      const isDirectLinkAccessible = hasAccess(item.url);
      const isCategoryWithVisibleChildren = (item.items && visibleSubItems && visibleSubItems.length > 0);

      if (isDirectLinkAccessible || isCategoryWithVisibleChildren) {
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
  const { user, loading: authLoading, can } = useAuth();
  const pathname = usePathname();
  const [organization, setOrganization] = useState<any>(null);
  const [orgLoading, setOrgLoading] = useState(true);

  const isSuperuser = user?.is_superuser || false;
  const allowedRoutes = user?.allowedRoutes || [];

  const hasAccess = useCallback((path: string): boolean => {
    if (isSuperuser) return true;
    for (const pattern of allowedRoutes) {
      const regex = new RegExp('^' + pattern.replace(/\[.*?\]/g, '[^/]+') + '$');
      if (regex.test(path)) return true;
    }
    return false;
  }, [isSuperuser, allowedRoutes]);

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
    if (isSuperuser) {
        return FULL_NAV_ITEMS.map(item => ({
            ...item,
            isActive: pathname === item.url || (item.items && item.items.some(sub => pathname.startsWith(sub.url))),
            items: item.items?.map(subItem => ({
                ...subItem,
                isActive: pathname.startsWith(subItem.url),
            }))
        }));
    }
    return filterNavItemsByRouteAccess(FULL_NAV_ITEMS, hasAccess, can, pathname);
  }, [isSuperuser, pathname, hasAccess, can]);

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