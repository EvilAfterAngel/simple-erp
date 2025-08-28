// app/inventory/purchasechallan/[id]/page.tsx

import { notFound } from "next/navigation";
import { getPurchaseChallan } from "../actions/PCactions";
import { PurchaseChallan } from "../types/PCtype";

import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import PurchaseChallanDetailPage from "./PurchaseChallanDetailPage";

interface PageProps {
  params: {
    id: string; // Ensure this matches your folder name [id]
  };
}

export default async function Page({ params }: PageProps) {
  // ... (no changes to the data fetching logic)
  const challanId = Number(params.id);
  let challanData: PurchaseChallan | null = null;
  let error: string | null = null;

  if (isNaN(challanId)) {
    notFound();
  }

  try {
    challanData = await getPurchaseChallan(challanId);
  } catch (e: any) {
    console.error(`Failed to fetch Purchase Challan with ID ${params.id}:`, e);
    error = e.message || "Failed to load the Purchase Challan.";
  }
  
  // ... (no changes to the error handling JSX)
  if (error || !challanData) {
    // ... same as before
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
            <div className="flex flex-1 flex-col items-center justify-center p-4">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-destructive">Error</h2>
              <p className="mt-2 text-muted-foreground">{error || `Purchase Challan with ID ${params.id} not found.`}</p>
               <Button variant="outline" className="mt-6" asChild>
                <Link href="/inventory/purchasechallan">
                  <ChevronLeft className="h-4 w-4 mr-2" /> Back to Challans
                </Link>
              </Button>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      {/* ADDED: print:hidden to hide the entire sidebar when printing */}
      <AppSidebar className="print:hidden" />
      <SidebarInset>
        {/* ADDED: print:hidden to hide the app header when printing */}
        <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12 print:hidden">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb />
          </div>
        </header>
        {/* UPDATED: Removed padding and background classes that would interfere with print layout */}
        <div className="flex-1">
            <PurchaseChallanDetailPage initialChallanData={challanData} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}