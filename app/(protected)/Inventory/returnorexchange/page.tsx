import type { Metadata } from "next";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import ReturnExchangeTabs from "./return-exchange-tabs";


export const metadata: Metadata = {
  title: "Purchase Returns & Exchanges | Inventory Management",
  description: "Manage claims, credits, refunds, and exchanges with suppliers.",
};

export default function ReturnAndExchangePage() {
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
            <div className="w-full max-w-7xl mx-auto mt-8 p-4">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-3xl font-bold">SOCL & Exchanges</h1>
                  <p className="text-muted-foreground">
                    Manage claims, credits, refunds, and exchanges with Customer.
                  </p>
                </div>
              </div>
              <ReturnExchangeTabs />
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}