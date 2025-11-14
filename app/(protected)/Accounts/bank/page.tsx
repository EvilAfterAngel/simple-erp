'use client';

import { useState, useEffect } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { CreditCard, Banknote, Landmark, Coins, Smartphone } from 'lucide-react';
import Banks from './banks/bank';
import BankAccounts from './bankaccounts/bankaccount';
import PaymentTypes from './paymentTypes/patymenttypes';
import BranchCashAccounts from './branchaccounts/branchaccounts';
import MFSPayments from './mfspaymet/mfspayment';
import PettyCashAccounts from './pettycashaccounts/pettycashaccounts';
import CentralCashAccounts from './centralcashaccounts/centralcashaccounts';

type BankPagesType = "all bank" | "bank account's" | "mfs account" | "cash account's"| "petty cash balance"| "payment type's"| "central cash balance";

function Page() {
    const [activePage, setActivePage] = useState<BankPagesType>("all bank");

    useEffect(() => {
        let title = '';
        switch (activePage) {
            case "all bank":
                title = "All Bank";
                break;
            case "bank account's":
                title = "Bank Account's";
                break;
            case "mfs account":
                title = "MFS Account";
                break;
            case "petty cash balance":
                title = "Petty Cash Balance";
                break;
            case "cash account's":
                title = "Branch Cash Account's";
                break;
            case "payment type's":
                title = "Payment Type's";
            case "central cash balance":
                title = "Central Cash Account's";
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
        case "all bank":
            PageComponent = Banks;
            break;
        case "bank account's":
            PageComponent = BankAccounts;
            break;
        case "mfs account":
            PageComponent = MFSPayments;
            break;
        case "payment type's":
            PageComponent = PaymentTypes;
            break;
        case "cash account's":
            PageComponent = BranchCashAccounts;
            break;
        case "petty cash balance":
            PageComponent = PettyCashAccounts;
            break;
        case "central cash balance":
            PageComponent = CentralCashAccounts;
            break;
        default:
            PageComponent = () => <div>Invalid Page Type</div>;
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
            <div className="px-6">
                <div className="flex space-x-2 justify-start">
                    <PageButton
                        isActive={activePage === "all bank"}
                        onClick={() => setActivePage("all bank")}
                        title="All Bank"
                        icon={<Landmark className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "bank account's"}
                        onClick={() => setActivePage("bank account's")}
                        title="Bank Account's"
                        icon={<Banknote className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "mfs account"}
                        onClick={() => setActivePage("mfs account")}
                        title="MFS Account"
                        icon={<Smartphone className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "payment type's"}
                        onClick={() => setActivePage("payment type's")}
                        title="Payment Type's"
                        icon={<CreditCard className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "cash account's"}
                        onClick={() => setActivePage("cash account's")}
                        title="Branch Balance"
                        icon={<Banknote className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "petty cash balance"}
                        onClick={() => setActivePage("petty cash balance")}
                        title="Petty Cash Balance"
                        icon={<Coins className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "central cash balance"}
                        onClick={() => setActivePage("central cash balance")}
                        title="Central Cash Balance"
                        icon={<Landmark className="h-4 w-4" />}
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