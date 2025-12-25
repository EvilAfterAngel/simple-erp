'use client';

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { usePathname } from 'next/navigation';
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";
import { Skeleton } from "./ui/skeleton";
import { OrganizationSwitcher } from "./OrganizationSwitcher";

// REFACTOR: Import useAuth instead of usePermissions
import { useAuth } from "@/context/AuthContext";
import { FULL_NAV_ITEMS, NavItem } from "@/lib/nav-config";
import { getPublicOrganization } from "@/app/(protected)/Settings/organization/actions/organization";

// --- HELPER FUNCTION: This logic is good, but we will create the 'hasAccess' function it needs below ---
const filterNavItemsByRouteAccess = (
  items: NavItem[],
  hasAccess: (url: string) => boolean,
  pathname: string
): NavItem[] => {
  return items
    .map((item): NavItem | null => {
      let visibleSubItems: NavItem['items'] = undefined;
      if (item.items) {
        visibleSubItems = item.items
          .filter(subItem => hasAccess(subItem.url))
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
  // REFACTOR: Use the useAuth hook to get user data and loading state.
  const { user, loading: authLoading } = useAuth();
  
  const pathname = usePathname();
  const [organization, setOrganization] = useState<any>(null);
  const [orgLoading, setOrgLoading] = useState(true);

  // REFACTOR: Derive necessary values directly from the user object.
  const isSuperuser = user?.is_superuser || false;
  const allowedRoutes = user?.allowedRoutes || [];

  // REFACTOR: Recreate the `hasAccess` logic here. This ensures client-side UI
  // filtering uses the SAME logic as the server-side middleware for consistency.
  const hasAccess = useCallback((path: string): boolean => {
    // Superusers always have access.
    if (isSuperuser) return true;
    
    // Check against the user's specific route patterns.
    for (const pattern of allowedRoutes) {
      // Create a regex to handle dynamic routes like /path/[id]
      const regex = new RegExp('^' + pattern.replace(/\[.*?\]/g, '[^/]+') + '$');
      if (regex.test(path)) {
        return true;
      }
    }
    return false;
  }, [isSuperuser, allowedRoutes]); // This function updates if the user or their permissions change.

  useEffect(() => {
    const fetchOrganization = async () => {
        setOrgLoading(true);
        try {
            const activeOrg = await getPublicOrganization();
            setOrganization(activeOrg);
        } catch (error) {
            console.error("Failed to fetch active organization:", error);
        } finally {
            setOrgLoading(false);
        }
    };
    fetchOrganization();
  }, []);
  
  // REFACTOR: Combine the auth loading state with the organization loading state.
  const isLoading = authLoading || orgLoading;

  const filteredNavItems = useMemo(() => {
    if (isSuperuser) {
        // Simple logic for superuser: show everything.
        return FULL_NAV_ITEMS.map(item => ({
            ...item,
            isActive: pathname === item.url || (item.items && item.items.some(sub => pathname.startsWith(sub.url))),
            items: item.items?.map(subItem => ({
                ...subItem,
                isActive: pathname.startsWith(subItem.url),
            }))
        }));
    }
    
    // For regular users, filter based on their allowed routes using our new `hasAccess` function.
    return filterNavItemsByRouteAccess(FULL_NAV_ITEMS, hasAccess, pathname);
  }, [isSuperuser, pathname, hasAccess]); // REFACTOR: `hasAccess` is now a dependency.

  return (
    <Sidebar
      collapsible="icon"
      variant="floating"
      className="border-r border-border"
      {...props}
    >
      <SidebarHeader className="p-2">
        <OrganizationSwitcher organization={organization} isLoading={isLoading} />
      </SidebarHeader>
      <SidebarContent className="pt-2">
        {isLoading ? (
          <div className="space-y-2 px-3">
             <Skeleton className="h-8 w-full rounded-md" />
             <Skeleton className="h-8 w-full rounded-md" />
             <Skeleton className="h-8 w-full rounded-md" />
             <Skeleton className="h-8 w-full rounded-md" />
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