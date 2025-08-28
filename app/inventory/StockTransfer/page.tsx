// app\inventory\StockTransfer\page.tsx
import { Metadata } from "next";
import StockTransferClient from "./StockTransferClient";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import BreadCrumb from "@/components/BreadCrumb";

export const metadata: Metadata = {
  title: "Stock Transfers",
  description: "Manage Stock Transfers",
};

export default function StockTransferPage() {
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
        <StockTransferClient />
      </SidebarInset>
    </SidebarProvider>
  );
}
