'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import {
  Users,
  BriefcaseBusiness,
  Building,
  ShieldUser,
  GitCompareArrows,
  Factory,
  Split,
  ArrowLeft,
} from 'lucide-react';
import Warehouse from './warehouse/warehouses';
import Branch from './branch/branch';
import Departments from './department/departments';
import OrganizationsList from './organization/organizations/orgaizationsList';
import RoleManagement from './RolePermissions/RolePermissionsList';
import UserListPage from './users/userlistpage';
import AccessControlPage from './access_control/access_control';
import Link from 'next/link';

type PageType = 'warehouse' | 'branch' | 'department' | 'organization' | 'RolePermissions' | 'access_control' | 'users';

const PAGE_CONFIG: Record<PageType, {
  title: string;
  icon: React.ReactNode;
  description: string;
  component: React.ComponentType<any>;
}> = {
  warehouse: {
    title: 'Warehouses',
    icon: <Factory className="h-4 w-4" />,
    description: 'Manage warehouse locations and inventory storage',
    component: Warehouse,
  },
  branch: {
    title: 'Branches',
    icon: <Split className="h-4 w-4" />,
    description: 'Manage business branches and their configurations',
    component: Branch,
  },
  department: {
    title: 'Departments',
    icon: <BriefcaseBusiness className="h-4 w-4" />,
    description: 'Manage organizational departments and teams',
    component: Departments,
  },
  organization: {
    title: 'Organizations',
    icon: <Building className="h-4 w-4" />,
    description: 'Configure organization settings and structure',
    component: OrganizationsList,
  },
  RolePermissions: {
    title: 'Role & Permission',
    icon: <ShieldUser className="h-4 w-4" />,
    description: 'Manage user roles and access permissions',
    component: RoleManagement,
  },
  access_control: {
    title: 'UI Access Control',
    icon: <GitCompareArrows className="h-4 w-4" />,
    description: 'Control UI element access for different roles',
    component: AccessControlPage,
  },
  users: {
    title: 'Users',
    icon: <Users className="h-4 w-4" />,
    description: 'Manage user accounts and access',
    component: UserListPage,
  }
};

// Add a default page in case the URL parameter is invalid
const DEFAULT_PAGE: PageType = 'warehouse';

function Page() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Safely parse the page parameter from URL
  const getInitialPage = (): PageType => {
    const pageParam = searchParams.get('page');
    if (pageParam && pageParam in PAGE_CONFIG) {
      return pageParam as PageType;
    }
    return DEFAULT_PAGE;
  };

  const [activePage, setActivePage] = useState<PageType>(getInitialPage);

  // Update URL when active page changes
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (activePage !== DEFAULT_PAGE) {
      params.set('page', activePage);
    } else {
      params.delete('page');
    }
    const newUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;
    window.history.replaceState(null, '', newUrl);
  }, [activePage, searchParams]);

  // Update document title
  useEffect(() => {
    document.title = `${PAGE_CONFIG[activePage]?.title || 'Settings'} - Configuration`;
  }, [activePage]);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb />
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 pt-0">
          <div className="flex-1">
            <PageSwitcher activePage={activePage} setActivePage={setActivePage} />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export default Page;

interface PageSwitcherProps {
  activePage: PageType;
  setActivePage: (page: PageType) => void;
}

function PageSwitcher({ activePage, setActivePage }: PageSwitcherProps) {
  // Add safety check for activePage
  const validActivePage = activePage in PAGE_CONFIG ? activePage : DEFAULT_PAGE;
  const ActiveComponent = PAGE_CONFIG[validActivePage].component;

  return (
    <div className="w-full">
      {/* Page Navigation Header */}
      <div className="bg-background border-b">
        <div className="container mx-auto px-6 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Left side: Title and back button */}
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Settings & Configuration
                </h1>
                <p className="text-muted-foreground">
                  Manage your system settings and configurations
                </p>
              </div>
            </div>
          </div>
          
          {/* Navigation Tabs */}
          <div className="mt-6">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PAGE_CONFIG) as PageType[]).map((pageType) => (
                <PageButton
                  key={pageType}
                  isActive={validActivePage === pageType}
                  onClick={() => setActivePage(pageType)}
                  title={PAGE_CONFIG[pageType].title}
                  icon={PAGE_CONFIG[pageType].icon}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Component will handle its own container and design */}
      <div className="container mx-auto px-6 py-8">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            {PAGE_CONFIG[validActivePage].icon}
            <h2 className="text-xl font-semibold">{PAGE_CONFIG[validActivePage].title}</h2>
          </div>
          <p className="text-muted-foreground">{PAGE_CONFIG[validActivePage].description}</p>
        </div>
        <ActiveComponent />
      </div>
    </div>
  );
}

interface PageButtonProps {
  isActive: boolean;
  onClick: () => void;
  title: string;
  icon: React.ReactNode;
}

function PageButton({ isActive, onClick, title, icon }: PageButtonProps) {
  return (
    <Button
      variant={isActive ? "default" : "ghost"}
      onClick={onClick}
      className={`flex items-center space-x-2 rounded-full px-4 py-2 transition-all hover:scale-105 ${
        isActive ? 'shadow-lg scale-105' : ''
      }`}
    >
      {icon}
      <span>{title}</span>
    </Button>
  );
}