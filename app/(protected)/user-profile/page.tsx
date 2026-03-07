'use client';

import { useState, useEffect } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { RollerCoaster, UserCog } from 'lucide-react';
import ProfilePage from './profile/profile';
import AttendanceList from './UsersAttendance/UsersAttendanceList';

type PageType = 'profile' | 'attendance';

const PAGE_CONFIG: Record<PageType, {
  title: string;
  icon: React.ReactNode;
  description: string;
  component: React.ComponentType<any>;
}> = {
  profile: {
    title: 'Profile',
    icon: <UserCog className="h-4 w-4" />,
    description: 'Manage your profile information and settings',
    component: ProfilePage,
  },
  attendance: {
    title: 'Attendance',
    icon: <RollerCoaster className="h-4 w-4" />,
    description: 'View your attendance records and history',
    component: AttendanceList,
  },
};

function Page() {
  const [activePage, setActivePage] = useState<PageType>('profile');

  // Update document title
  useEffect(() => {
    document.title = `${PAGE_CONFIG[activePage]?.title || 'User'} - Dashboard`;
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
  const ActiveComponent = PAGE_CONFIG[activePage].component;

  return (
    <div className="w-full">
      {/* Page Navigation Header - Matching your settings layout */}
      <div className="bg-background border-b">
        <div className="container mx-auto px-6 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Left side: Title */}
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Users Page
              </h1>
              <p className="text-muted-foreground">
                Manage your personal information and records
              </p>
            </div>
          </div>
          
          {/* Navigation Tabs */}
          <div className="mt-6">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PAGE_CONFIG) as PageType[]).map((pageType) => (
                <PageButton
                  key={pageType}
                  isActive={activePage === pageType}
                  onClick={() => setActivePage(pageType)}
                  title={PAGE_CONFIG[pageType].title}
                  icon={PAGE_CONFIG[pageType].icon}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Component container */}
      <div className="container mx-auto px-6 py-8">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            {PAGE_CONFIG[activePage].icon}
            <h2 className="text-xl font-semibold">{PAGE_CONFIG[activePage].title}</h2>
          </div>
          <p className="text-muted-foreground">{PAGE_CONFIG[activePage].description}</p>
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