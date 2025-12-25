// app/(protected)/Sale/invoice-receipts/payment-receipts/[id]/page.tsx
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { fetchCompanyLogoData } from '@/app/(protected)/PrintData/actions'; 
import type { Metadata } from 'next';
import ReceiptDetailClient from './payment-receipts-details-client';

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const id = params.id;
  return {
    title: `Invoice Receipt #${id} Detail`,
    description: `Details for invoice receipt number ${id}`,
  };
}


export default async function Page({ params }: PageProps) {
  const { id } = params;
  const initialLogoData = await fetchCompanyLogoData();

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
            {/* Render your Client Component list here */}

            <ReceiptDetailClient
              id={id}
              initialLogoData={initialLogoData}
            />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}