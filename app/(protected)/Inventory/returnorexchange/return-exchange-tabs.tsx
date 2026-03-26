// app\(protected)\Inventory\returnorexchange\return-exchange-tabs.tsx
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PurchaseReturnsList from "./returns/page";
import PurchaseExchangesPage from "./exchanges/page";
import { useEffect, useState } from "react";

export default function ReturnExchangeTabs() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState("returns");

  // Initialize tab from URL
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "returns" || tabParam === "exchanges") {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    
    // Update URL without page reload
    const params = new URLSearchParams(searchParams);
    params.set("tab", value);
    const newUrl = `?${params.toString()}`;
    
    // Update browser URL
    router.push(newUrl, { scroll: false });
  };

  return (
    <Tabs 
      value={activeTab} 
      onValueChange={handleTabChange}
      className="w-full"
    >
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