// app/Sale/invoice/[id]/page.tsx

import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import InvoiceUpdatePage from '@/app/(protected)/Sale/invoice/InvoiceUpdatePage';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { FileText } from 'lucide-react';

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await params; // Await params before accessing
  const id = params.id;
  return {
    title: `Invoice #${id} Detail`,
    description: `Details for invoice number ${id}`,
  };
}

export default async function Page({ params }: PageProps) {
  await params; // Await params before accessing
  const { id } = params;
  const invoiceId = parseInt(id, 10);

  if (isNaN(invoiceId)) {
    return <div>Invalid Invoice ID</div>;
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
            <Link href={`/Sale/invoice/${id}/invoice-pdf-viewer`} passHref>
            </Link>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min">
            <InvoiceUpdatePage invoiceId={invoiceId} />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}