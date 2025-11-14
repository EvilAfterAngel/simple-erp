'use client';

import { useState, useEffect } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Earth, HandCoins, Ship } from 'lucide-react';
import LeaveandHolidayApproval from './LeaveandHolidayApproval/LeaveandHolidayApproval';
import GlobalHolidaysManagement from './GlobalHoliday/globalholiday';
import PaidLeaveManagement from './PaidLeave/PaidLeave';


type PagesType = "Leave Request" | "Global Holiday" | "Paid Leave";

function Page() {
    const [activePage, setActivePage] = useState<PagesType>("Leave Request");

    useEffect(() => {
        let title = '';
        switch (activePage) {
            case "Leave Request":
                title = "Leave Request";
                break;
            case "Global Holiday":
                title = "Global Holiday";
                break;
            case "Paid Leave":
                title = "Paid Leave";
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
    activePage: PagesType;
    setActivePage: (page: PagesType) => void;
}

function PageSwitcher({ activePage, setActivePage }: PageSwitcherProps) {
    let PageComponent;
    switch (activePage) {
        case "Leave Request":
            PageComponent = LeaveandHolidayApproval;
            break;
        case "Global Holiday":
            PageComponent = GlobalHolidaysManagement;
            break;
        case "Paid Leave":
            PageComponent = PaidLeaveManagement;
            break;
        default:
            PageComponent = () => <div>Invalid Page Type</div>;
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8 bg-background text-foreground">
            <div className="px-6">
                <div className="flex space-x-2 justify-start">
                    <PageButton
                        isActive={activePage === "Leave Request"}
                        onClick={() => setActivePage("Leave Request")}
                        title="Leave Request"
                        icon={<Ship className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "Global Holiday"}
                        onClick={() => setActivePage("Global Holiday")}
                        title="Global Holiday"
                        icon={<Earth className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === "Paid Leave"}
                        onClick={() => setActivePage("Paid Leave")}
                        title="Paid Leave"
                        icon={<HandCoins className="h-4 w-4" />}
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