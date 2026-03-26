// app/(protected)/Projects/projects/[id]/page.tsx
import { Metadata } from "next";
import { Separator } from "@/components/ui/separator";
import BreadCrumb from "@/components/BreadCrumb";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import ProjectDetailPage from "../../features/projects/pages/ProjectDetailPage";

export const metadata: Metadata = {
    title: "Project Details | Project Management",
    description: "View and manage project details",
};

interface PageProps {
    params: Promise<{
        id: string;
    }>;
}

export default async function ProjectDetailRoutePage({ params }: PageProps) {
    const { id } = await params;

    // Validate that id is a number
    const projectId = parseInt(id);
    const isValidId = !isNaN(projectId) && projectId > 0;

    if (!isValidId) {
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
                        <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min flex items-center justify-center">
                            <Card className="max-w-md w-full">
                                <CardContent className="pt-6">
                                    <div className="text-center">
                                        <div className="p-3 bg-destructive/10 rounded-full w-fit mx-auto mb-4">
                                            <AlertCircle className="h-12 w-12 text-destructive" />
                                        </div>
                                        <h1 className="text-2xl font-bold text-destructive mb-2">Invalid Project ID</h1>
                                        <p className="text-muted-foreground mb-6">
                                            The project ID "{id}" is not valid. Project IDs must be numbers.
                                        </p>
                                        <Button asChild>
                                            <Link href="/Projects/projects">
                                                <ArrowLeft className="mr-2 h-4 w-4" />
                                                Back to Projects
                                            </Link>
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </SidebarInset>
            </SidebarProvider>
        );
    }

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
                        <ProjectDetailPage />
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}