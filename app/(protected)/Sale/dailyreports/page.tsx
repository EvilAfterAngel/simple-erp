'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  ClipboardMinus,
  Factory,
  Split,
} from 'lucide-react';
import DailySalesReportPage from './dailysalereport/dailysalereport';
import PettyCashReportPage from './pettycashreport/pettycashreport';
import CashflowPage from './dailycashflow/dailycashflowreport';

type PageType = 'DailySalesReportPage' | 'PettyCashReportPage'| 'CashflowPage';

const PAGE_CONFIG: Record<PageType, {
  title: string;
  icon: React.ReactNode;
  description: string;
}> = {
  DailySalesReportPage: {
    title: 'Daily Sale Reports',
    icon: <Factory className="h-4 w-4" />,
    description: 'Manage Daily Sale Reports'
  },
  PettyCashReportPage: {
    title: 'Petty Cash Report',
    icon: <Split className="h-4 w-4" />,
    description: 'Petty Cash Report'
  },
  CashflowPage: {
    title: 'Cash Flow Report',
    icon: <ClipboardMinus className="h-4 w-4" />,
    description: 'Cash Flow Report'
  }
};

function Page() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPage = (searchParams.get('page') as PageType) || 'DailySalesReportPage'; // Fixed: Changed default from 'warehouse'

  const [activePage, setActivePage] = useState<PageType>(initialPage);

  // Update URL when active page changes
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (activePage !== 'DailySalesReportPage') {
      params.set('page', activePage);
    } else {
      params.delete('page');
    }
    const newUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;
    window.history.replaceState(null, '', newUrl);
  }, [activePage, searchParams]);

  // Update document title
  useEffect(() => {
    if (PAGE_CONFIG[activePage]) {
      document.title = `${PAGE_CONFIG[activePage].title} - Reports`;
    }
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
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min">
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
  let PageComponent;
  switch (activePage) {
    case 'DailySalesReportPage':
      PageComponent = DailySalesReportPage;
      break;
    case 'PettyCashReportPage':
      PageComponent = PettyCashReportPage;
      break;
    case 'CashflowPage':
      PageComponent = CashflowPage;
      break;
    default:
      PageComponent = () => <div>Invalid Report Type</div>;
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {PAGE_CONFIG[activePage]?.title || 'Reports'}
              </h1>
              <p className="text-muted-foreground">
                {PAGE_CONFIG[activePage]?.description || 'Manage reports'}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Navigation Tabs */}
          <div className="mb-6">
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
          
          {/* Page Content */}
          <div className="mt-6">
            <PageComponent/>
          </div>
        </CardContent>
      </Card>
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
      variant={isActive ? "default" : "outline"}
      onClick={onClick}
      className={`flex items-center space-x-2 rounded-full px-4 py-2 transition-all ${isActive ? 'shadow-md' : 'hover:shadow-sm'}`}
    >
      {icon}
      <span>{title}</span>
    </Button>
  );
}