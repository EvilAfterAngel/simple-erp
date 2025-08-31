'use client';

import React, { useEffect, useState } from "react";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";

import { Skeleton } from "./ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { OrganizationSwitcher } from "./OrganizationSwitcher";
import { getActiveOrganization } from "@/app/Settings/organization/actions/organization";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {

  const { loading: authLoading } = useAuth();

  const [organization, setOrganization] = useState<{
    id: number;
    name: string;
    logo?: string;
  } | null>(null);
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
  const isLoading = authLoading || orgLoading;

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
          <NavMain items={[]} />
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-border pt-2">
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}