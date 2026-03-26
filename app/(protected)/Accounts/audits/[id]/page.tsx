// app/(protected)/Accounts/audits/[id]/page.tsx
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import type { Metadata } from 'next';
import AuditDetailPage from "../pages/AuditDetailPage";

export const metadata: Metadata = {
    title: 'Audit Details',
    description: 'View audit trail details',
};

interface PageProps {
    params: Promise<{
        id: string;
    }>;
}

// The page layout component, which is the default export for the route.
export default async function Page({ params }: PageProps) {
    const { id } = await params;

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
                        <AuditDetailPage id={id} />
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}