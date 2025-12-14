// AppSidebar.tsx

'use client';

import React, { useEffect, useState, useMemo } from "react";
import { usePathname } from 'next/navigation';
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";
import { Skeleton } from "./ui/skeleton";
import { OrganizationSwitcher } from "./OrganizationSwitcher";
import { getActiveOrganization } from "@/app/(protected)/PrintData/actions";
import { usePermissions } from "@/context/PermissionContext";
import { FULL_NAV_ITEMS, NavItem, DepartmentName } from "@/lib/nav-config";

// Helper function to determine access based on department
const filterNavItems = (
  items: NavItem[],
  userDepartment: string | undefined,
  pathname: string,
  can: (permission: string) => boolean
): NavItem[] => {
  if (!userDepartment) return [];

  const isAdmin = userDepartment === 'Administrator';

  return items
    .map((item): NavItem | null => { // Explicitly type the return of map
      const isAuthorizedByDept = isAdmin || item.departments.includes('*') || item.departments.includes(userDepartment as DepartmentName);
      const isAuthorizedByPerm = !item.permission || can(item.permission);

      if (isAuthorizedByDept && isAuthorizedByPerm) {
        let filteredSubItems: NavItem['items'] = undefined;
        if (item.items) {
          filteredSubItems = item.items
            .filter(subItem => !subItem.permission || can(subItem.permission))
            .map(subItem => ({
              ...subItem,
              isActive: pathname.startsWith(subItem.url),
            }));
        }

        if (item.items && (!filteredSubItems || filteredSubItems.length === 0)) {
          return null;
        }

        const isActive = pathname === item.url || (filteredSubItems && filteredSubItems.some(sub => sub.isActive));

        return {
          ...item,
          isActive: !!isActive,
          items: filteredSubItems,
        };
      }
      return null;
    })
    .filter((item): item is NavItem => item !== null);
};


export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, isLoading: permissionsLoading, isSuperuser, can } = usePermissions();
  const pathname = usePathname();

  const [organization, setOrganization] = useState<any>(null);
  const [orgLoading, setOrgLoading] = useState(true);

  useEffect(() => {
    const fetchOrganization = async () => {
        setOrgLoading(true);
        try {
            const activeOrg = await getActiveOrganization();
            setOrganization(activeOrg);
        } catch (error) {
            console.error("Failed to fetch active organization:", error);
        } finally {
            setOrgLoading(false);
        }
    };
    fetchOrganization();
  }, []);
  
  const isLoading = permissionsLoading || orgLoading;

  const userDepartmentName = user?.department?.department_name;
  
  const filteredNavItems = useMemo(() => {
    // Superusers see everything
    if (isSuperuser) {
        return FULL_NAV_ITEMS.map(item => ({
            ...item,
            isActive: pathname === item.url || (item.items && item.items.some(sub => pathname.startsWith(sub.url))),
        })) as NavItem[]; // <-- Fix: Assert the resulting array type
    }
    
    return filterNavItems(FULL_NAV_ITEMS, userDepartmentName, pathname, can);
  }, [userDepartmentName, isSuperuser, pathname, can]);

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
          <NavMain items={filteredNavItems} /> // <-- Pass the filtered items
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-border pt-2">
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}