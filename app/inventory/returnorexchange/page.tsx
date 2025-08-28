// File: app/inventory/returnorexchange/page.tsx

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PurchaseReturnsList from "./returns/page";

// --- THE FIX IS HERE ---
// This now correctly imports the page component from the 'exchanges' folder
import PurchaseExchangesPage from "./exchanges/page"; 

// This is a Server Component, so it's clean and simple.
// It composes the two list pages (which are client components) into a tabbed interface.
export default function ReturnAndExchangePage() {
  return (
    <div className="w-full max-w-7xl mx-auto mt-8 p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Purchase Returns & Exchanges</h1>
          <p className="text-muted-foreground">
            Manage claims, credits, refunds, and exchanges with suppliers.
          </p>
        </div>
      </div>

      <Tabs defaultValue="returns" className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:w-[400px]">
          <TabsTrigger value="returns">Returns</TabsTrigger>
          <TabsTrigger value="exchanges">Exchanges</TabsTrigger>
        </TabsList>
        <TabsContent value="returns" className="mt-4">
          {/* Renders the returns list page within this tab */}
          <PurchaseReturnsList />
        </TabsContent>
        <TabsContent value="exchanges" className="mt-4">
          {/* Renders the exchanges list page within this tab */}
          <PurchaseExchangesPage />
        </TabsContent>
      </Tabs>
    </div>
  );
}