'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { SendHorizontal, History, ArrowLeft } from 'lucide-react';

// Components
import { AccountTransferForm } from './account-transfer-form';
import { AccountTransferHistory } from './account-transfer-history';

// Actions & Types
import { getBranches } from '../../Settings/branch/actions/Branchactions';
import { getUser } from '@/lib/auth';
import { Branch } from '../../Settings/branch/types/branchtypes';
import Link from 'next/link';

// Define specific type for UserData based on the form's expectations
type UserData = {
    id: number;
    branch?: number | { id: number; name: string } | null;
} | null;

type PageType = 'create' | 'history';

const PAGE_CONFIG: Record<PageType, {
  title: string;
  browserTitle: string; // Used for Metadata/Browser Tab
  icon: React.ReactNode;
  description: string;
}> = {
  create: {
    title: 'Create Transfer',
    browserTitle: 'New Transfer',
    icon: <SendHorizontal className="h-4 w-4" />,
    description: 'Initiate a new internal fund transfer between accounts',
  },
  history: {
    title: 'Transfer History',
    browserTitle: 'Transfer History',
    icon: <History className="h-4 w-4" />,
    description: 'View and track all previous internal account transfers',
  }
};

export default function Page() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Initialize state with explicit types to fix TS errors
  const [activePage, setActivePage] = useState<PageType>((searchParams.get('tab') as PageType) || 'create');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [userData, setUserData] = useState<UserData>(null);

  // 1. Dynamic Metadata Hook
  useEffect(() => {
    const siteName = "Drosophila ERP"; // Change to your project name
    const currentConfig = PAGE_CONFIG[activePage];
    document.title = `${currentConfig.browserTitle} | ${siteName}`;
    
    // Optional: Update meta description dynamically
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', currentConfig.description);
    }
  }, [activePage]);

  // 2. Data Loading Hook
  useEffect(() => {
    const loadInitialData = async () => {
        try {
            const [branchData, user] = await Promise.all([
                getBranches(), 
                getUser()
            ]);
            setBranches(branchData?.results || []);
            setUserData(user as UserData);
        } catch (error) {
            console.error("Failed to load transfer page data:", error);
        }
    };

    loadInitialData();
  }, []);

  // Update URL search params when tab changes
  const handleTabChange = (type: PageType) => {
    setActivePage(type);
    const params = new URLSearchParams(searchParams);
    params.set('tab', type);
    router.replace(`?${params.toString()}`);
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 px-4 border-b">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4" />
          <BreadCrumb />
        </header>

        <div className="w-full">
          {/* Header & Tabs */}
          <div className="bg-background border-b">
            <div className="container mx-auto px-6 py-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">Account Transfers</h1>
                  <p className="text-muted-foreground text-sm">Manage and track internal fund movements</p>
                </div>
                <Button variant="outline" size="sm" asChild>
                    <Link href="/Accounts"><ArrowLeft className="mr-2 h-4 w-4"/> Go Back</Link>
                </Button>
              </div>

              {/* Navigation Tab Buttons */}
              <div className="flex gap-2">
                {(Object.keys(PAGE_CONFIG) as PageType[]).map((type) => (
                  <Button
                    key={type}
                    variant={activePage === type ? "default" : "ghost"}
                    onClick={() => handleTabChange(type)}
                    className={`rounded-full transition-all ${
                        activePage === type ? 'shadow-md scale-105' : 'hover:bg-muted'
                    }`}
                  >
                    {PAGE_CONFIG[type].icon}
                    <span className="ml-2">{PAGE_CONFIG[type].title}</span>
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Content Area */}
          <div className="container mx-auto px-6 py-8">
            <div className="mb-6">
                <p className="text-sm text-muted-foreground italic border-l-2 pl-2 border-primary">
                    {PAGE_CONFIG[activePage].description}
                </p>
            </div>
            
            {/* Render selected component */}
            {activePage === 'create' ? (
              <AccountTransferForm branches={branches} userData={userData} />
            ) : (
              <AccountTransferHistory />
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}