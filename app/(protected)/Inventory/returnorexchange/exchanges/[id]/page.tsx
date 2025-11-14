// File: app/Inventory/returnorexchange/exchanges/[id]/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, ArrowLeft, ArrowRight, XCircle } from "lucide-react";
// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils/utils";
import { PurchaseExchange, PurchaseReturn } from "../../types/PRtype";
import { PurchaseOrderDetail } from "@/app/(protected)/Inventory/purchaseorder/types/POtype";
import { getPurchaseExchange, getPurchaseReturn } from "../../actions/PRactions";
import { getPurchaseOrderDetailById } from "@/app/(protected)/Inventory/purchaseorder/actions/POactions";


const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export default function PurchaseExchangeDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const [exchange, setExchange] = useState<PurchaseExchange | null>(null);
  const [returnedItem, setReturnedItem] = useState<PurchaseReturn | null>(null);
  const [newItem, setNewItem] = useState<PurchaseOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const exchangeId = Number(params.id);

  const fetchDetails = useCallback(async () => {
    if (isNaN(exchangeId)) {
      setError("Invalid Purchase Exchange ID.");
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);

    try {
      const exchangeData = await getPurchaseExchange(exchangeId);
      setExchange(exchangeData);

      const [returnedData, newData] = await Promise.all([
        getPurchaseReturn(exchangeData.returned_item_return),
        getPurchaseOrderDetailById(exchangeData.new_purchased_item)
      ]);
      setReturnedItem(returnedData);
      setNewItem(newData);

    } catch (err: any) { // --- THIS WAS THE LINE WITH THE ERROR ---
      setError(`Failed to load details: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [exchangeId]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  if (isLoading) return <div className="flex justify-center items-center h-screen"><Loader2 className="h-10 w-10 animate-spin" /></div>;
  if (error) return <div className="text-center h-screen flex flex-col justify-center items-center text-destructive"><XCircle className="h-10 w-10 mb-4" /><CardTitle>Error</CardTitle><CardDescription>{error}</CardDescription><Button onClick={() => router.back()} className="mt-4">Go Back</Button></div>;
  if (!exchange || !returnedItem || !newItem) return <div className="text-center h-screen">Could not load complete exchange details.</div>;

  const returnedValue = returnedItem.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0);
  const newValue = parseFloat(newItem.total_price);
  const priceDifference = newValue - returnedValue;

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Purchase Exchange #{exchange.id}</h1>
          <p className="text-muted-foreground">Exchanged on: {formatDate(exchange.created_at)}</p>
        </div>
        <Button onClick={() => router.push('/Inventory/returnorexchange/exchanges')} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to List
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Item Returned */}
        <Card className="h-full">
            <CardHeader>
                <CardTitle className="text-destructive">Item Returned</CardTitle>
                <CardDescription>Sent back to supplier</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="font-semibold">{returnedItem.details.map(d => `${d.quantity}x ${d.product_name}`).join(', ')}</p>
                <p className="text-sm text-muted-foreground">From PO: {returnedItem.order_number}</p>
                <Separator className="my-2" />
                <p className="font-bold text-lg">{formatCurrency(returnedValue)}</p>
                <p className="text-xs text-muted-foreground">Value</p>
            </CardContent>
        </Card>

        {/* Arrow Icon */}
        <div className="text-center text-muted-foreground">
            <ArrowRight size={48} className="mx-auto" />
        </div>

        {/* New Item Received */}
        <Card className="h-full">
            <CardHeader>
                <CardTitle className="text-primary">New Item Received</CardTitle>
                <CardDescription>Received from supplier</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="font-semibold">{newItem.quantity}x {newItem.product_name}</p>
                 <p className="text-sm text-muted-foreground">On PO: {newItem.order_number}</p>
                <Separator className="my-2" />
                <p className="font-bold text-lg">{formatCurrency(newValue)}</p>
                <p className="text-xs text-muted-foreground">Value</p>
            </CardContent>
        </Card>
      </div>

      {/* --- THIS IS THE MODIFIED SECTION --- */}
      <Card className="mt-6">
          <CardHeader>
              <CardTitle>Financial Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {priceDifference === 0 ? (
                <p>This was an even exchange. The value of the new item was equal to the refund for the returned item.</p>
            ) : priceDifference > 0 ? (
                <p className="text-destructive">An additional payment of <span className="font-bold">{formatCurrency(priceDifference)}</span> was required as the new item was more expensive than the returned item.</p>
            ) : (
                <p className="text-primary">A net refund of <span className="font-bold">{formatCurrency(Math.abs(priceDifference))}</span> was issued as the new item was less expensive than the returned item.</p>
            )}
             <p className="text-sm text-muted-foreground mt-2">Status: <Badge variant={exchange.exchanged ? 'default' : 'secondary'}>{exchange.exchanged ? "Completed" : "Processing"}</Badge></p>
             <p className="text-sm text-muted-foreground mt-1">Processed by: {exchange.created_by_email || 'System'}</p>
          </CardContent>
      </Card>
      {/* --- END OF MODIFIED SECTION --- */}
    </div>
  );
}