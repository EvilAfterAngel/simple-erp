"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { API_MEDIA_URL } from "@/config/defaults";
import { getPublicOrganization } from "@/app/(protected)/Settings/organization/actions/organization";


interface OrganizationProps {
  organization?: {
    id: number;
    name: string;
    address?: string;
    phone?: string;
    logo?: string;
  } | null;
  isLoading?: boolean;
}

export function OrganizationSwitcher({ organization, isLoading }: OrganizationProps) {
  const router = useRouter();
  const [logo, setLogo] = React.useState<string | null>(organization?.logo || null);
  const [organizationName, setOrganizationName] = React.useState<string | null>(organization?.name || null);
  const [isFetching, setIsFetching] = React.useState(false);

  React.useEffect(() => {
    const fetchOrganizationData = async () => {
      if (organization?.logo && organization?.name) return;

      try {
        setIsFetching(true);
        const activeOrg = await getPublicOrganization();
        if (activeOrg) {
          setLogo(activeOrg.logo || null);
          setOrganizationName(activeOrg.name || null);
        }
      } catch (error) {
        console.error("Failed to fetch organization data:", error);
      } finally {
        setIsFetching(false);
      }
    };

    fetchOrganizationData();
  }, [organization]);

  const displayLogo = organization?.logo
  ? organization.logo.startsWith("http") 
    ? organization.logo 
    : `${API_MEDIA_URL}${organization.logo}`
  : logo;
  const displayName = organization?.name || organizationName;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          aria-label="Organization"
          onClick={() => router.push("/")}
        >
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-transparent">
            {isLoading || isFetching ? (
              <div className="mr-4 h-9 w-9 bg-gray-200 rounded-full animate-pulse" />
            ) : displayLogo ? (
              <Image
                src={displayLogo}
                alt="Organization Logo"
                width={36}
                height={36}
                className="sidebar-logo dark:invert dark:brightness-0 dark:hue-rotate-180" // Add this line
                unoptimized={!displayLogo.startsWith("/")}
              />
            ) : (
              <div className="mr-4 h-9 w-9 bg-gray-200 rounded-full" />
            )}
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">{displayName}</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}