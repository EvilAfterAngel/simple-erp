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
    id: string;
  };
}

// Create a type that matches what the component expects
type PurchaseChallanForDetailPage = Omit<PurchaseChallan, 'delivery_date'> & {
  delivery_date: string;
};

export default async function Page(props: Promise<PageProps>) {
  const { params } = await props;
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
  
  if (error || !challanData) {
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

  // Convert the data to match the component's expected type
  const challanDataForComponent: PurchaseChallanForDetailPage = {
    ...challanData,
    delivery_date: challanData.delivery_date || "",
  };

  return (
    <SidebarProvider>
      <AppSidebar className="print:hidden" />
      <SidebarInset>
        <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12 print:hidden">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb />
          </div>
        </header>
        <div className="flex-1">
            <PurchaseChallanDetailPage initialChallanData={challanDataForComponent} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}