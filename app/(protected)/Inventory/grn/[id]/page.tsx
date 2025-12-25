// app/Inventory/grn/[id]/page.tsx
import { getGrn } from "../actions/GRNactions";
import { GoodsReceiptNote } from "../types/GRNTypes";

import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import GoodsReceiptNotesDetailPage from "./grn-detail-client";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function Page(props: PageProps) {
  const params = await props.params;
  const grnId = Number(params.id);
  
  let grnData: GoodsReceiptNote | null = null;
  let error: string | null = null;

  try {
    grnData = await getGrn(grnId);
  } catch (e: any) {
    console.error(`Failed to fetch GRN with ID ${grnId}:`, e);
    error = e.message || "Failed to load the Goods Receipt Note.";
  }

  if (error || !grnData) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-1 items-center justify-center p-4">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-destructive">Error</h2>
              <p className="mt-2 text-muted-foreground">{error || `Goods Receipt Note with ID ${grnId} not found.`}</p>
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
            <GoodsReceiptNotesDetailPage initialGrnData={grnData} />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}