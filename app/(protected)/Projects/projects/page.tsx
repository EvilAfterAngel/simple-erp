// app/(protected)/Projects/projects/page.tsx
import { Metadata } from "next";
import { Suspense } from "react";
import { Separator } from "@/components/ui/separator";
import BreadCrumb from "@/components/BreadCrumb";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import ProjectsPage from "../features/projects/pages/ProjectsPage";

export const metadata: Metadata = {
    title: "Projects | Project Management",
    description: "View and manage all projects",
};

// Loading component for Suspense fallback
function ProjectsPageLoading() {
    return (
        <div className="w-full min-h-screen bg-background">
            <div className="p-3 md:p-6 space-y-4">
                <Skeleton className="h-10 w-full max-w-md" />
                <div className="grid gap-4">
                    <Skeleton className="h-32 w-full" />
                    <Skeleton className="h-32 w-full" />
                    <Skeleton className="h-32 w-full" />
                </div>
            </div>
        </div>
    );
}

export default function ProjectsListRoutePage() {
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
                        <Suspense fallback={<ProjectsPageLoading />}>
                            <ProjectsPage />
                        </Suspense>
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}