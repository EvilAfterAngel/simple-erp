import type { Metadata } from "next";
import ReturnExchangeTabs from "./return-exchange-tabs";


export const metadata: Metadata = {
  title: "Purchase Returns & Exchanges | Inventory Management",
  description: "Manage claims, credits, refunds, and exchanges with suppliers.",
};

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
      <ReturnExchangeTabs />

    </div>
  );
}