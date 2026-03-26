// app/(protected)/Projects/dashboard/page.tsx
import { Metadata } from "next";
import { Separator } from "@/components/ui/separator";
import BreadCrumb from "@/components/BreadCrumb";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import ProjectDashboardPage from "./dashboardpage";

export const metadata: Metadata = {
    title: "Project Dashboard",
    description: "Project Management Dashboard",
};

export default function ProjectDashboardRoutePage() {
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
                        <ProjectDashboardPage />
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}