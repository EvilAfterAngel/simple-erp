//app\(protected)\HR\Holidays\page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Earth, Ship } from 'lucide-react';
import LeaveandHolidayApproval from './LeaveandHolidayApproval/LeaveandHolidayApproval';
import GlobalHolidaysManagement from './GlobalHoliday/globalholiday';
import PaidLeaveManagement from './PaidLeave/PaidLeave';
import { CustomCoinsIcon } from '@/components/icons/CustomCoinsIcon';

type TabType = 'leave-request' | 'global-holiday' | 'paid-leave';

const TAB_CONFIG = {
  'leave-request': {
    label: 'Leave Request',
    icon: <Ship className="h-4 w-4" />,
    component: LeaveandHolidayApproval,
  },
  'global-holiday': {
    label: 'Global Holiday',
    icon: <Earth className="h-4 w-4" />,
    component: GlobalHolidaysManagement,
  },
  'paid-leave': {
    label: 'Paid Leave',
    icon: <CustomCoinsIcon className="h-4 w-4" />,
    component: PaidLeaveManagement,
  },
};

function Page() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const getInitialTab = (): TabType => {
    const tabParam = searchParams.get('tab') as TabType;
    return tabParam && TAB_CONFIG[tabParam] ? tabParam : 'leave-request';
  };

  const [activeTab, setActiveTab] = useState<TabType>(getInitialTab());

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    
    if (activeTab === 'leave-request') {
      params.delete('tab');
    } else {
      params.set('tab', activeTab);
    }
    
    const newUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;
    window.history.replaceState(null, '', newUrl);
    
    document.title = `${TAB_CONFIG[activeTab].label} | HR Management`;
  }, [activeTab, searchParams]);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
  };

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
            <TabSwitcher 
              activeTab={activeTab} 
              setActiveTab={handleTabChange} 
            />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export default Page;

interface TabSwitcherProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

function TabSwitcher({ activeTab, setActiveTab }: TabSwitcherProps) {
  const ActiveComponent = TAB_CONFIG[activeTab].component;

  return (
    <div className="w-full">
      {/* Simple tab navigation at the top */}
      <div className="bg-background border-b">
        <div className="container mx-auto px-6 py-4">
          <div className="flex space-x-2">
            {(Object.entries(TAB_CONFIG) as [TabType, typeof TAB_CONFIG[TabType]][]).map(([tabKey, tab]) => (
              <TabButton
                key={tabKey}
                isActive={activeTab === tabKey}
                onClick={() => setActiveTab(tabKey)}
                title={tab.label}
                icon={tab.icon}
              />
            ))}
          </div>
        </div>
      </div>
      
      {/* Component will handle its own container and design */}
      <ActiveComponent />
    </div>
  );
}

interface TabButtonProps {
  isActive: boolean;
  onClick: () => void;
  title: string;
  icon: React.ReactNode;
}

function TabButton({ isActive, onClick, title, icon }: TabButtonProps) {
  return (
    <Button
      variant={isActive ? "default" : "ghost"}
      onClick={onClick}
      className={`flex items-center space-x-2 rounded-full px-4 py-2 ${
        isActive ? 'shadow-lg' : ''
      }`}
    >
      {icon}
      <span>{title}</span>
    </Button>
  );
}