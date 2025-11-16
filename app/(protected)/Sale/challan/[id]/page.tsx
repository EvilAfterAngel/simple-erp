// app\v1\challan\[id]\page.tsx
import { notFound } from "next/navigation";
import { getChallanById } from "../actions/challanActions";
import { Challan } from "../types/challanTypes";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import ChallanDetailPage from "./InvoiceChallanDetailPage";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Challan Detail',
  description: 'Challan In Details',
};

interface PageProps {
  params: {
    id: string;
  };
}

export default async function Page({ params }: PageProps) {
  const challanId = Number(params.id);
  let challanData: Challan | null = null;
  let error: string | null = null;

  if (isNaN(challanId)) {
    notFound();
  }

  try {
    challanData = await getChallanById(challanId);
  } catch (e: any) {
    console.error(`Failed to fetch Invoice Challan with ID ${params.id}:`, e);
    error = e.message || "Failed to load the Invoice Challan.";
  }

  if (error || !challanData) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-1 flex-col items-center justify-center p-4">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-destructive">Error</h2>
              <p className="mt-2 text-muted-foreground">
                {error || `Invoice Challan with ID ${params.id} not found.`}
              </p>
              <Button variant="outline" className="mt-6" asChild>
                <Link href="/Sale/challan">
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
          <ChallanDetailPage challanData={challanData} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}