//app\(protected)\HR\Branch-time-table\page.tsx
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import type { Metadata } from 'next';
import BranchTimeTableList from "./branchtimetableList";

export const metadata: Metadata = {
  title: 'Branch TimeTable | Drosophila ERP',
  description: 'List Of All Branch TimeTable',
};

export default function Page() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* --- Standardized Header --- */}
        <header className="flex h-16 shrink-0 items-center gap-2 px-4 border-b transition-all">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <BreadCrumb />
        </header>

        {/* --- Main Content Section (Consistent Background) --- */}
        <div className="flex flex-1 flex-col gap-4 p-2 md:p-4 pt-0 bg-muted/20">
          
          {/* --- XXXXL / Ultra-wide Support Container --- */}
          <div className="w-full max-w-[1800px] mx-auto mt-4 md:mt-8">
            
            {/* --- Content Area with Consistent Card Look --- */}
            <div className="px-4 md:px-6 pb-10">
              <div className="bg-background rounded-xl border p-2 md:p-6 shadow-sm min-h-[80vh] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
                {/* 
                  The BranchTimeTableList component is now wrapped in the 
                  standardized professional container used across the app.
                */}
                <BranchTimeTableList searchParams={{}} />
              </div>
            </div>

          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}