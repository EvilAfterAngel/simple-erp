'use client';

import { useState, useEffect } from 'react';
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import {
  Users,
  BriefcaseBusiness,
  Building,
  ShieldUser,
  GitCompareArrows,
  Shield,
} from 'lucide-react';
import Departments from './department/departments';
import OrganizationsList from './organization/organizations/orgaizationsList';
import RoleManagement from './RolePermissions/RolePermissionsList';
import UserListPage from './users/userlistpage';
import AccessControlPage from './access_control/access_control';

type PageType = 'department' | 'organization' | 'RolePermissions' | 'access_control' | 'users';

function Page() {
    const [activePage, setActivePage] = useState<PageType>('department');

    useEffect(() => {
        let title = '';
        switch (activePage) {
            case 'department':
                title = 'Department Settings';
                break;
            case 'organization':
                title = 'Organization Setup';
                break;
            case 'RolePermissions':
                title = 'Role & Permissions Setup';
                break;
            case 'access_control':
                title = 'Access Control Setup';
                break;    
            case 'users':
                title = 'User Setup';
                break;
            default:
                title = 'Settings';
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
        case 'department':
            PageComponent = Departments;
            break;
        case 'organization':
            PageComponent = OrganizationsList;
            break;
        case 'RolePermissions':
            PageComponent = RoleManagement;
            break;
        case 'access_control':
            PageComponent = AccessControlPage;
            break;
        case 'users':
            PageComponent = UserListPage;
            break;
        default:
            PageComponent = () => <div>Invalid Setting Type</div>;
    }

    return (
        <div className="w-full max-w-7xl mx-auto mt-8 bg-muted/50 text-foreground">
            <div className="w-full max-w-7xl mx-auto bg-muted/50 text-foreground">
                <div className="flex flex-wrap gap-2 mb-6">
                    <PageButton
                        isActive={activePage === 'department'}
                        onClick={() => setActivePage('department')}
                        title="Departments"
                        icon={<BriefcaseBusiness className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === 'organization'}
                        onClick={() => setActivePage('organization')}
                        title="Organizations"
                        icon={<Building className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === 'RolePermissions'}
                        onClick={() => setActivePage('RolePermissions')}
                        title="Role & Permission"
                        icon={<ShieldUser className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === 'access_control'}
                        onClick={() => setActivePage('access_control')}
                        title="UI Access Control"
                        icon={<GitCompareArrows className="h-4 w-4" />}
                    />
                    <PageButton
                        isActive={activePage === 'users'}
                        onClick={() => setActivePage('users')}
                        title="Users"
                        icon={<Users className="h-4 w-4" />}
                    />
                </div>
            </div>
            <PageComponent searchParams={{}} />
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