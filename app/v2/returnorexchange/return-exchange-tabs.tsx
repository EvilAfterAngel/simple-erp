"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PurchaseReturnsList from "./returns/page";
import PurchaseExchangesPage from "./exchanges/page"; 

export default function ReturnExchangeTabs() {
  return (
    <Tabs defaultValue="returns" className="w-full">
      <TabsList className="grid w-full grid-cols-2 sm:w-[400px]">
        <TabsTrigger value="returns">Returns</TabsTrigger>
        <TabsTrigger value="exchanges">Exchanges</TabsTrigger>
      </TabsList>
      <TabsContent value="returns" className="mt-4">
        <PurchaseReturnsList />
      </TabsContent>
      <TabsContent value="exchanges" className="mt-4">
        <PurchaseExchangesPage />
      </TabsContent>
    </Tabs>
  );
}