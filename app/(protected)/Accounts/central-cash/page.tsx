'use client';

import { useState, useEffect } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Coins, Landmark, ArrowUpCircle, ArrowLeft } from 'lucide-react';
import CCList from './cclist/cclist';
import WithdrawalsList from './ccwithdrawal/centralcashwithdrawals';
import DepositsList from './ccdeposit/centralcashdeposits';
import { Toaster } from '@/components/ui/sonner';
import Link from 'next/link';


type BankPagesType = "list of central cash" | "central cash deposit" | "central cash withdrawal";

function Page() {
    const [activePage, setActivePage] = useState<BankPagesType>("list of central cash");

    useEffect(() => {
        let title = '';
        switch (activePage) {
            case "list of central cash":
                title = "All Central Cash";
                break;
            case "central cash deposit":
                title = "Central Cash Deposit";
                break;
            case "central cash withdrawal":
                title = "Central Cash Withdral";
        }
        document.title = title;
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
    activePage: BankPagesType;
    setActivePage: (page: BankPagesType) => void;
}

function PageSwitcher({ activePage, setActivePage }: PageSwitcherProps) {
    let PageComponent;
    switch (activePage) {
        case "list of central cash":
            PageComponent = CCList;
            break;
        case "central cash deposit":
            PageComponent = DepositsList;
            break;
        case "central cash withdrawal":
            PageComponent = WithdrawalsList;
            break;
        default:
            PageComponent = () => <div>Invalid Page Type</div>;
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8 text-foreground">
            <Toaster />

            <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
                    <Link href="/Accounts">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>
            <div className="px-6">
                <div className="flex space-x-2 justify-start">
                    <PageButton
                        isActive={activePage === "list of central cash"}
                        onClick={() => setActivePage("list of central cash")}
                        title="Central Cash"
                        icon={<Landmark className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "central cash deposit"}
                        onClick={() => setActivePage("central cash deposit")}
                        title="Cash Deposit"
                        icon={<Coins className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "central cash withdrawal"}
                        onClick={() => setActivePage("central cash withdrawal")}
                        title="Cash Withdrawal"
                        icon={<ArrowUpCircle className="h-4 w-4" />}
                    />
                </div>
            </div>
            <div className="px-6">
                <PageComponent />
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
            className={`flex items-center space-x-2 rounded-full px-4 py-2 hover:scale-105 transition-transform ${
                isActive ? 'shadow-lg scale-105' : ''
            }`}
        >
            {icon}
            <span>{title}</span>
        </Button>
    );
}