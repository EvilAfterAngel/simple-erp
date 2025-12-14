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

function Page() {
    const [activePage, setActivePage] = useState<PageType>('profile');

    useEffect(() => {
        const titles = {
            profile: 'User Profile',
            attendance: 'User Attendance'
        };
        document.title = titles[activePage] || 'User Dashboard';
    }, [activePage]);

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all">
                    <div className="flex items-center gap-2 px-4 w-full">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                        <BreadCrumb />
                    </div>
                </header>
                <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
                    <div className="min-h-[calc(100vh-8rem)] flex-1 rounded-xl bg-muted/50">
                        <PageSwitcher activePage={activePage} setActivePage={setActivePage} />
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}

interface PageSwitcherProps {
    activePage: PageType;
    setActivePage: (page: PageType) => void;
}

function PageSwitcher({ activePage, setActivePage }: PageSwitcherProps) {
    const PageComponent = {
        profile: ProfilePage,
        attendance: AttendanceList,
    }[activePage] || (() => <div>Invalid Page Type</div>);

    return (
        <div className="w-full mx-auto p-4 sm:p-6">
            {/* Responsive navigation */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6 sm:mb-8">
                <PageButton
                    isActive={activePage === 'profile'}
                    onClick={() => setActivePage('profile')}
                    title="Profile"
                    icon={<UserCog className="h-4 w-4" />}
                />
                <PageButton
                    isActive={activePage === 'attendance'}
                    onClick={() => setActivePage('attendance')}
                    title="Attendance"
                    icon={<RollerCoaster className="h-4 w-4" />}
                />
            </div>
            
            {/* Content area */}
            <div className="w-full">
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
            variant={isActive ? "default" : "outline"}
            onClick={onClick}
            className={`
                flex items-center justify-center sm:justify-start 
                gap-2 rounded-lg px-4 py-3 transition-all
                text-sm sm:text-base font-medium
                ${isActive 
                    ? 'shadow-lg transform scale-[1.02]' 
                    : 'hover:scale-[1.02] hover:shadow-md'
                }
                w-full sm:w-auto min-w-[140px]
            `}
        >
            {icon}
            <span>{title}</span>
        </Button>
    );
}

export default Page;