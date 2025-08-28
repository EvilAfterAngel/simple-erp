'use client';

import { useState, useEffect } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeftRight, RefreshCw } from 'lucide-react';
import PaymentReceipts from './payment-receipts/payment-receipts-list';




type ReportType = 'payment-receipts';

function Page() {
    const [activePage, setActivePage] = useState<ReportType>('payment-receipts');

    useEffect(() => {
        let title = '';
        switch (activePage) {
            case 'payment-receipts':
                title = 'Payment Receipts';
                break;
            default:
                title = 'Receipts';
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
                        <ReceiptSwitcher activePage={activePage} setActivePage={setActivePage} />
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}

export default Page;

interface ReportSwitcherProps {
    activePage: ReportType;
    setActivePage: (page: ReportType) => void;
}

function ReceiptSwitcher({ activePage, setActivePage }: ReportSwitcherProps) {
    let ReportComponent;
    switch (activePage) {
        case 'payment-receipts':
            ReportComponent = PaymentReceipts;
            break;
        default:
            ReportComponent = () => <div>Invalid Report Type</div>;
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
            <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
                <div className="flex space-x-2">
                    <ReportButton
                        isActive={activePage === 'payment-receipts'}
                        onClick={() => setActivePage('payment-receipts')}
                        title="Payment Receipts"
                    />
                </div>
            </div>
            <ReportComponent />
        </div>
    );
}


interface ReportButtonProps {
    isActive: boolean;
    onClick: () => void;
    title: string;
}

function ReportButton({ isActive, onClick, title }: ReportButtonProps) {
    return (
        <Button
            variant={isActive ? "default" : "ghost"}
            onClick={onClick}
            className={`flex items-center space-x-2 rounded-full px-${isActive ? '6' : '4'} py-${isActive ? '3' : '2'} hover:scale-105 ${isActive ? 'shadow-lg scale-105' : ''}`}
        >
            <RefreshCw className="h-4 w-4" />
            <span>{title}</span>
        </Button>
    );
}