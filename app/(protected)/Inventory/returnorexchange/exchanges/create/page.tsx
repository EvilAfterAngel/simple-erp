// File: app/Inventory/returnorexchange/exchanges/create/page.tsx
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, PlusCircle } from "lucide-react";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils/utils";
import { PurchaseExchange, PurchaseReturn, PurchaseReturnStatus } from "../../types/PRtype"; // Import Status Enum
import { PurchaseOrderDetail } from "@/app/(protected)/Inventory/purchaseorder/types/POtype";
import { getPurchaseReturns, createPurchaseExchange } from "../../actions/PRactions";
import { getPurchaseOrderDetails } from "@/app/(protected)/Inventory/purchaseorder/actions/POactions";
import { Label } from "@/components/ui/label";

export default function CreatePurchaseExchangePage() {
  const router = useRouter();

  const [allReturns, setAllReturns] = useState<PurchaseReturn[]>([]);
  const [poItems, setPoItems] = useState<PurchaseOrderDetail[]>([]);
  
  const [selectedReturnId, setSelectedReturnId] = useState<string>("");
  const [selectedPoItemId, setSelectedPoItemId] = useState<string>("");

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      try {
        const returnsResponse = await getPurchaseReturns();
        const returnsData = (returnsResponse as any).results || returnsResponse;
        
        const poItemsData = await getPurchaseOrderDetails();
        
        setAllReturns(Array.isArray(returnsData) ? returnsData : []);
        setPoItems(poItemsData);
      } catch (err: any) {
        setError(`Failed to load data: ${err.message}`);
        toast.error(`Error fetching data: ${err.message}`);
      } finally {
        setIsLoading(false);
      }
    };
    fetchInitialData();
  }, []);
  
  // --- FIX 3: Filter returns to only show those that are processed ---
  const eligibleReturns = useMemo(() => {
    return allReturns.filter(r => r.status === PurchaseReturnStatus.PROCESSED);
  }, [allReturns]);


  const selectedReturn = useMemo(() => {
    return allReturns.find(r => r.id.toString() === selectedReturnId);
  }, [allReturns, selectedReturnId]);

  const selectedPoItem = useMemo(() => {
    return poItems.find(item => item.id.toString() === selectedPoItemId);
  }, [poItems, selectedPoItemId]);

  const returnedValue = useMemo(() => {
      if (!selectedReturn) return 0;
      return selectedReturn.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0);
  }, [selectedReturn]);

  const newValue = useMemo(() => {
      if (!selectedPoItem) return 0;
      return parseFloat(selectedPoItem.total_price);
  }, [selectedPoItem]);

  const priceDifference = useMemo(() => newValue - returnedValue, [newValue, returnedValue]);

  const handleCreateExchange = async () => {
    if (!selectedReturnId || !selectedPoItemId) {
      toast.error("Please select both a processed return and a new item.");
      return;
    }

    setIsCreating(true);
    try {
      // --- FIX 2: Simplified payload for the backend ---
      const newExchangePayload = {
        returned_item_return: Number(selectedReturnId),
        new_purchased_item: Number(selectedPoItemId),
      };
      
      const created = await createPurchaseExchange(newExchangePayload as PurchaseExchange);
      toast.success(`Exchange #${created.id} created successfully!`);
      router.push(`/Inventory/returnorexchange/exchanges/${created.id}`);

    } catch (err: any) {
      toast.error(`Failed to create exchange: ${err.message}`);
    } finally {
        setIsCreating(false);
    }
  };

  if (isLoading) return <div className="flex justify-center items-center h-screen"><Loader2 className="h-10 w-10 animate-spin" /></div>;
  if (error) return <div className="text-center text-destructive">{error}</div>;

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Create New Purchase Exchange</h1>
          <p className="text-muted-foreground">Select a processed return and a new item to exchange.</p>
        </div>
        <Button onClick={() => router.push('/Inventory/returnorexchange')} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to List
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
            <CardHeader>
                <CardTitle>Item Returned</CardTitle>
                <CardDescription>Select a processed return to exchange.</CardDescription>
            </CardHeader>
            <CardContent>
                <Label htmlFor="return-select">Processed Returns</Label>
                <Select onValueChange={setSelectedReturnId} value={selectedReturnId}>
                    <SelectTrigger id="return-select">
                        <SelectValue placeholder="Select a processed return..." />
                    </SelectTrigger>
                    <SelectContent>
                        {eligibleReturns.length > 0 ? eligibleReturns.map(r => (
                            <SelectItem key={r.id} value={r.id.toString()}>
                                Return #{r.id} - {r.details.map(d => d.product_name).join(', ')} ({formatCurrency(r.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0))})
                            </SelectItem>
                        )) : <div className="p-4 text-sm text-muted-foreground">No processed returns available for exchange.</div>}
                    </SelectContent>
                </Select>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>New Item to Purchase</CardTitle>
                <CardDescription>Select a new PO item to receive.</CardDescription>
            </CardHeader>
            <CardContent>
                <Label htmlFor="po-item-select">Purchase Order Items</Label>
                <Select onValueChange={setSelectedPoItemId} value={selectedPoItemId}>
                    <SelectTrigger id="po-item-select">
                        <SelectValue placeholder="Select a new item..." />
                    </SelectTrigger>
                    <SelectContent>
                        {poItems.map(item => (
                            <SelectItem key={item.id} value={item.id.toString()}>
                               {item.quantity}x {item.product_name} ({formatCurrency(parseFloat(item.total_price))})
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </CardContent>
        </Card>
      </div>

      {selectedReturnId && selectedPoItemId && (
          <Card className="mt-6">
              <CardHeader>
                  <CardTitle>Exchange Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                  <div className="flex justify-between">
                      <span>Value of Returned Item (Refund):</span>
                      <span className="font-semibold text-destructive">-{formatCurrency(returnedValue)}</span>
                  </div>
                  <div className="flex justify-between">
                      <span>Value of New Item (Payment):</span>
                      <span className="font-semibold text-primary">+{formatCurrency(newValue)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-4">
                      <span>Net Financial Impact:</span>
                      <span>{formatCurrency(priceDifference)}</span>
                  </div>
                  {/* --- FIX 1: Updated Financial Summary Text --- */}
                  {priceDifference > 0 && <p className="text-sm text-muted-foreground">An additional payment of {formatCurrency(priceDifference)} will be required for the new item.</p>}
                  {priceDifference < 0 && <p className="text-sm text-muted-foreground">After the exchange, a net refund of {formatCurrency(Math.abs(priceDifference))} will be received from the supplier.</p>}
                  {priceDifference === 0 && <p className="text-sm text-muted-foreground">This is an even exchange; the new item's cost matches the refund amount.</p>}
              </CardContent>
          </Card>
      )}

      <div className="mt-6 flex justify-end">
          <Button 
            onClick={handleCreateExchange} 
            disabled={isCreating || !selectedReturnId || !selectedPoItemId}
          >
            {isCreating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
            Create Exchange
          </Button>
      </div>
    </div>
  );
}