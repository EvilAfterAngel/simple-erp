'use client';

import { useState, useEffect, useMemo } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Coins, Landmark, ArrowUpCircle, ArrowLeft } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import Link from 'next/link';

// --- AUTH & PERMISSIONS ---
import { useAuth } from "@/context/AuthContext";

// --- SUB-COMPONENTS ---
import CCList from './cclist/cclist';
import WithdrawalsList from './ccwithdrawal/centralcashwithdrawals';
import DepositsList from './ccdeposit/centralcashdeposits';

type BankPagesType = "list of central cash" | "central cash deposit" | "central cash withdrawal";

export default function CentralCashPage() {
    const [activePage, setActivePage] = useState<BankPagesType>("list of central cash");
    const { can, loading: authLoading } = useAuth();

    useEffect(() => {
        let title = '';
        switch (activePage) {
            case "list of central cash": title = "All Central Cash"; break;
            case "central cash deposit": title = "Central Cash Deposit"; break;
            case "central cash withdrawal": title = "Central Cash Withdrawal"; break;
        }
        document.title = title;
    }, [activePage]);

    // Permissions logic
    const canViewDeposits = can('view_centralcashdeposit');
    const canViewWithdrawals = can('view_centralcashwithdrawal');

    // Memoized Page Content
    const PageComponent = useMemo(() => {
        switch (activePage) {
            case "list of central cash": return <CCList />;
            case "central cash deposit": return <DepositsList />;
            case "central cash withdrawal": return <WithdrawalsList />;
            default: return <div>Invalid Page Type</div>;
        }
    }, [activePage]);

    if (authLoading) {
        return <div className="p-8 text-center text-muted-foreground">Loading access permissions...</div>;
    }

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                {/* --- Header Section (Old Look) --- */}
                <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
                    <div className="flex items-center gap-2 px-4">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                        <BreadCrumb />
                    </div>
                </header>

                {/* --- Main Content Section (Old Look) --- */}
                <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
                    <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min p-6">
                        
                        <Toaster position="top-right" richColors />

                        {/* --- Back Button --- */}
                        <div className="flex items-center justify-between mb-6">
                            <Button variant="outline" size="sm" asChild>
                                <Link href="/Accounts">
                                    <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                                </Link>
                            </Button>
                        </div>

                        {/* --- Tab Switcher (Old Rounded Look) --- */}
                        <div className="flex space-x-2 justify-start mb-8">
                            <PageButton
                                isActive={activePage === "list of central cash"}
                                onClick={() => setActivePage("list of central cash")}
                                title="Central Cash"
                                icon={<Landmark className="h-4 w-4" />}
                            />
                            
                            {canViewDeposits && (
                                <PageButton
                                    isActive={activePage === "central cash deposit"}
                                    onClick={() => setActivePage("central cash deposit")}
                                    title="Cash Deposit"
                                    icon={<Coins className="h-4 w-4" />}
                                />
                            )}

                            {canViewWithdrawals && (
                                <PageButton
                                    isActive={activePage === "central cash withdrawal"}
                                    onClick={() => setActivePage("central cash withdrawal")}
                                    title="Cash Withdrawal"
                                    icon={<ArrowUpCircle className="h-4 w-4" />}
                                />
                            )}
                        </div>

                        {/* --- Rendered Content --- */}
                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                            {PageComponent}
                        </div>
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}

// --- Helper Components (Old UI Look: Rounded-Full) ---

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
            className={`flex items-center space-x-2 rounded-full px-4 py-2 hover:scale-105 transition-transform ${
                isActive ? 'shadow-lg scale-105 font-bold' : 'text-muted-foreground'
            }`}
        >
            {icon}
            <span>{title}</span>
        </Button>
    );
}