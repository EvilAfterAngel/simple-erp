// app/Inventory/purchasechallan/[id]/page.tsx

import { notFound, redirect } from "next/navigation";
import { getPurchaseChallan } from "../actions/PCactions";
import { PurchaseChallan } from "../types/PCtype";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import BreadCrumb from "@/components/BreadCrumb";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ChevronLeft, ShieldX } from "lucide-react";
import PurchaseChallanDetailPage from "./PurchaseChallanDetailPage";
import { getUser, getUIRules } from "@/lib/auth";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

type PurchaseChallanForDetailPage = Omit<PurchaseChallan, 'delivery_date'> & {
  delivery_date: string;
};

export default async function Page(props: PageProps) {
  const params = await props.params;
  const challanId = Number(params.id);
  const [user, allRules] = await Promise.all([getUser(), getUIRules()]);

  if (!user) {
    return redirect('/login');
  }

  // The rest of the permission logic is correct
  const userDepartment = user.department?.department_name;
  const firstGroup = user.groups?.[0];
  const userGroup = (typeof firstGroup === 'object' && firstGroup !== null) ? firstGroup.name : undefined;
  const matchingRule = allRules.find(
    (rule: any) => rule.department_name === userDepartment && rule.group_name === userGroup
  );
  const allowedRoutes = matchingRule ? matchingRule.route_patterns : [];
  const isAllowed = allowedRoutes.includes('/Inventory/purchasechallan/[id]');
  
  if (!isAllowed && !user.is_superuser) {
    // This access denied block is correct
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-1 flex-col items-center justify-center p-4">
            <div className="w-full max-w-md text-center">
              <div className="inline-block p-8 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <div className="flex flex-col items-center gap-4">
                  <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
                  <h1 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h1>
                  <p className="text-red-600 dark:text-red-400">You do not have permission to view this page.</p>
                  <Button variant="outline" asChild>
                    <Link href="/Inventory/purchasechallan">
                      <ChevronLeft className="h-4 w-4 mr-2" /> Back to Challans
                    </Link>
                  </Button> 
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  // The rest of the file is correct and does not need any changes.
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
    // This error block is correct
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
            <div className="flex flex-1 flex-col items-center justify-center p-4">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-destructive">Error</h2>
              <p className="mt-2 text-muted-foreground">{error || `Purchase Challan with ID ${params.id} not found.`}</p>
               <Button variant="outline" className="mt-6" asChild>
                <Link href="/Inventory/purchasechallan">
                  <ChevronLeft className="h-4 w-4 mr-2" /> Back to Challans
                </Link>
              </Button>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }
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