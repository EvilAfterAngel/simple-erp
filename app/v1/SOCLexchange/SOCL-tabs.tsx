"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SaleReturnsPage from "./SOCL/page";
import SaleExchangesPage from "./SaleExchanges/page"; 

export default function SOCLtabs() {
  return (
    <Tabs defaultValue="returns" className="w-full">
      <TabsList className="grid w-full grid-cols-2 sm:w-[400px]">
        <TabsTrigger value="returns">SOCL</TabsTrigger>
        <TabsTrigger value="exchanges">Exchanges</TabsTrigger>
      </TabsList>
      <TabsContent value="returns" className="mt-4">
        <SaleReturnsPage />
      </TabsContent>
      <TabsContent value="exchanges" className="mt-4">
        <SaleExchangesPage />
      </TabsContent>
    </Tabs>
  );
}