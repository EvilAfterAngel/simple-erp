// app\(protected)\Sale\refund-receipts\refund-receipts\[id]\page.tsx
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import type { Metadata } from 'next';
import ReceiptDetailPage from './payment-receipts-details';

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const id = params.id;
  return {
    title: `Refund Receipt #${id} Detail`,
    description: `Details for refund receipt number ${id}`,
  };
}


// The Page component itself is a Server Component by default.
export default function Page({ params }: PageProps) {
  const { id } = params;
  const receiptId = parseInt(id, 10); // Use receiptId

  if (isNaN(receiptId)) {
    return <div>Invalid Payment Receipt ID</div>;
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
            {/* Render your Client Component list here */}

            <ReceiptDetailPage params={{id: id}} />;
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}


