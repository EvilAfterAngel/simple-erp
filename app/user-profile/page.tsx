'use client';

import { useState, useEffect } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { RollerCoaster, UserCog,} from 'lucide-react';
import ProfilePage from './profile/profile';
import AttendanceList from './UsersAttendance/UsersAttendanceList';




type PageType = 'profile' | 'attendance' ;

function Page() {
    const [activePage, setActivePage] = useState<PageType>('profile');

    useEffect(() => {
        let title = '';
        switch (activePage) {
            case 'profile':
                title = 'User Profile';
                break;
            case 'attendance':
                title = 'User Attendance';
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
    activePage: PageType;
    setActivePage: (page: PageType) => void;
}

function PageSwitcher({ activePage, setActivePage }: PageSwitcherProps) {
    let PageComponent;
    switch (activePage) {
        case 'profile':
            PageComponent = ProfilePage;
            break;
        case 'attendance':
            PageComponent = AttendanceList;
            break;
        default:
            PageComponent = () => <div>Invalid Setting Type</div>;
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
            <div className="w-full max-w-7xl mx-auto bg-muted/50 text-foreground">
                <div className="flex flex-wrap gap-2 mb-6">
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
            </div>
            <PageComponent/>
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
            className={`flex items-center space-x-2 rounded-full px-4 py-2 transition-all ${isActive ? 'shadow-md scale-105' : 'hover:scale-105'}`}
        >
            {icon}
            <span>{title}</span>
        </Button>
    );
}