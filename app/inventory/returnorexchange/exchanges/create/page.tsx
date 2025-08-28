// File: app/inventory/returnorexchange/exchanges/create/page.tsx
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
import { PurchaseExchange, PurchaseReturn } from "../../types/PRtype";
import { PurchaseOrderDetail } from "@/app/inventory/purchaseorder/types/POtype";
// --- TODO: These actions need to be created ---
import { getPurchaseReturns, createPurchaseExchange } from "../../actions/PRactions";
import { getPurchaseOrderDetails } from "@/app/inventory/purchaseorder/actions/POactions";
import { Label } from "@/components/ui/label";


export default function CreatePurchaseExchangePage() {
  const router = useRouter();

  const [returns, setReturns] = useState<PurchaseReturn[]>([]);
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
        // --- MOCK: Using placeholder data ---
        // In a real scenario, you would fetch this from your API
        const returnsData = await getPurchaseReturns();
        const poItemsData = await getPurchaseOrderDetails();
        setReturns(returnsData);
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

  const selectedReturn = useMemo(() => {
    return returns.find(r => r.id.toString() === selectedReturnId);
  }, [returns, selectedReturnId]);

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
      toast.error("Please select both a returned item and a new item.");
      return;
    }

    setIsCreating(true);
    try {
      const newExchange: Partial<PurchaseExchange> = {
        returned_item_return: Number(selectedReturnId),
        new_purchased_item: Number(selectedPoItemId),
        price_difference: priceDifference,
        exchanged: true, // Or based on your business logic
        // created_by would be set on the server
      };
      
      // --- MOCK: This is a placeholder for the actual creation call ---
      const created = await createPurchaseExchange(newExchange as PurchaseExchange);
      toast.success(`Exchange #${created.id} created successfully!`);
      router.push(`/inventory/returnorexchange/exchanges/${created.id}`);

    } catch (err: any) {
      toast.error(`Failed to create exchange: ${err.message}`);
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
          <p className="text-muted-foreground">Select items to process an exchange.</p>
        </div>
        <Button onClick={() => router.push('/inventory/returnorexchange')} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to List
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
            <CardHeader>
                <CardTitle>Item to Return</CardTitle>
                <CardDescription>Select a purchase return to exchange.</CardDescription>
            </CardHeader>
            <CardContent>
                <Label htmlFor="return-select">Purchase Returns</Label>
                <Select onValueChange={setSelectedReturnId} value={selectedReturnId}>
                    <SelectTrigger id="return-select">
                        <SelectValue placeholder="Select a returned item..." />
                    </SelectTrigger>
                    <SelectContent>
                        {returns.map(r => (
                            <SelectItem key={r.id} value={r.id.toString()}>
                                Return #{r.id} - {r.details.map(d => d.product_name).join(', ')} ({formatCurrency(r.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0))})
                            </SelectItem>
                        ))}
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
                      <span>Value of Returned Item:</span>
                      <span className="font-semibold text-destructive">-{formatCurrency(returnedValue)}</span>
                  </div>
                  <div className="flex justify-between">
                      <span>Value of New Item:</span>
                      <span className="font-semibold text-primary">+{formatCurrency(newValue)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-4">
                      <span>Price Difference:</span>
                      <span>{formatCurrency(priceDifference)}</span>
                  </div>
                  {priceDifference > 0 && <p className="text-sm text-muted-foreground">Supplier will be owed an additional {formatCurrency(priceDifference)}.</p>}
                  {priceDifference < 0 && <p className="text-sm text-muted-foreground">A credit of {formatCurrency(Math.abs(priceDifference))} will be applied.</p>}
                  {priceDifference === 0 && <p className="text-sm text-muted-foreground">This is an even exchange.</p>}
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
