// app/(protected)/Inventory/returnorexchange/exchanges/create/page.tsx
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, PlusCircle, InfoIcon, ShieldX } from "lucide-react";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils/utils";
import { PurchaseExchange, PurchaseReturn, PurchaseReturnStatus } from "../../types/PRtype";
import { PurchaseOrderDetail } from "@/app/(protected)/Inventory/purchaseorder/types/POtype";
import { getPurchaseReturns, createPurchaseExchange } from "../../actions/PRactions";
import { getPurchaseOrderDetails } from "@/app/(protected)/Inventory/purchaseorder/actions/POactions";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export default function CreatePurchaseExchangePage() {
  const router = useRouter();
  const { can, loading: authLoading } = useAuth();

  const [allReturns, setAllReturns] = useState<PurchaseReturn[]>([]);
  const [poItems, setPoItems] = useState<PurchaseOrderDetail[]>([]);

  const [selectedReturnId, setSelectedReturnId] = useState<string>("");
  const [selectedPoItemId, setSelectedPoItemId] = useState<string>("");

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Permission checks
  const canView = can('view');
  const canCreate = can('add');

  useEffect(() => {
    const fetchInitialData = async () => {
      if (!canView) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const returnsResponse = await getPurchaseReturns(1, 100);
        const returnsData = returnsResponse.results || returnsResponse;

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

    if (!authLoading) {
      fetchInitialData();
    }
  }, [canView, authLoading]);

  const eligibleReturns = useMemo(() => {
    return allReturns.filter(r => r.status === PurchaseReturnStatus.APPROVED);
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

  // Helper function to get product name safely
  const getProductName = (item: PurchaseOrderDetail): string => {
    return (item as any).product?.product_name ||
      (item as any).product_name ||
      `Product #${(item as any).product}` ||
      'Unknown Product';
  };

  // Helper function to get order number safely
  const getOrderNumber = (item: PurchaseOrderDetail): string => {
    return (item as any).purchase_order?.order_number ||
      (item as any).order_number ||
      'N/A';
  };

  const handleCreateExchange = async () => {
    // Check create permission
    if (!canCreate) {
      toast.error("You don't have permission to create purchase exchanges.");
      return;
    }

    if (!selectedReturnId || !selectedPoItemId) {
      toast.error("Please select both an approved return and a new item.");
      return;
    }

    setIsCreating(true);
    try {
      const newExchangePayload = {
        returned_item_return: Number(selectedReturnId),
        new_purchased_item: Number(selectedPoItemId),
      };

      const created = await createPurchaseExchange(newExchangePayload);

      toast.success(`Exchange #${created.id} created successfully!`);
      router.push(`/Inventory/returnorexchange/exchanges/${created.id}`);

    } catch (err: any) {
      toast.error(`Failed to create exchange: ${err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  // Loading state
  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  // Access denied for view
  if (!canView) {
    return (
      <div className="w-full max-w-4xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
          <div className="flex flex-col items-center gap-4">
            <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
            <h1 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h1>
            <p className="text-red-600 dark:text-red-400">
              You do not have permission to view purchase exchanges.
            </p>
            <Link href="/Inventory/returnorexchange">
              <Button variant="outline">Back to Returns & Exchanges</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Access denied for create
  if (!canCreate) {
    return (
      <div className="w-full max-w-4xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8 border-dashed border-amber-500 bg-amber-50 dark:bg-amber-900/20">
          <div className="flex flex-col items-center gap-4">
            <ShieldX className="h-12 w-12 text-amber-600 dark:text-amber-400" />
            <h1 className="text-2xl font-bold text-amber-700 dark:text-amber-300">Permission Required</h1>
            <p className="text-amber-600 dark:text-amber-400">
              You have view-only access. You do not have permission to create purchase exchanges.
            </p>
            <Link href="/Inventory/returnorexchange/exchanges">
              <Button variant="outline">Back to Exchanges</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (isLoading) return (
    <div className="flex justify-center items-center h-screen">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
    </div>
  );

  if (error) return (
    <div className="text-center text-destructive p-8">
      <p>{error}</p>
      <Button onClick={() => router.back()} className="mt-4">
        Go Back
      </Button>
    </div>
  );

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Create New Purchase Exchange</h1>
          <p className="text-muted-foreground">
            Select an approved return and a new item to exchange.
          </p>
        </div>
        <Button onClick={() => router.push('/Inventory/returnorexchange/exchanges')} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Exchanges
        </Button>
      </div>

      <Alert className="mb-6 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
        <InfoIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertDescription className="text-blue-700 dark:text-blue-300">
          Exchanges can only be created from <strong>Approved</strong> returns.
          Once an exchange is created, you can process the financial settlement.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Item Returned</CardTitle>
            <CardDescription>
              Select an approved return to exchange.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="return-select" className="mb-2 block">
              Approved Returns
            </Label>
            <Select onValueChange={setSelectedReturnId} value={selectedReturnId}>
              <SelectTrigger id="return-select">
                <SelectValue placeholder="Select an approved return..." />
              </SelectTrigger>
              <SelectContent>
                {eligibleReturns.length > 0 ? (
                  eligibleReturns.map(r => (
                    <SelectItem key={r.id} value={r.id.toString()}>
                      Return #{r.id} - {r.details.map(d => d.product_name).join(', ')}
                      ({formatCurrency(r.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0))})
                    </SelectItem>
                  ))
                ) : (
                  <div className="p-4 text-sm text-muted-foreground text-center">
                    No approved returns available for exchange.
                  </div>
                )}
              </SelectContent>
            </Select>
            {eligibleReturns.length === 0 && (
              <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
                You need to approve a return claim first before creating an exchange.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>New Item to Purchase</CardTitle>
            <CardDescription>Select a new PO item to receive.</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="po-item-select" className="mb-2 block">
              Purchase Order Items
            </Label>
            <Select onValueChange={setSelectedPoItemId} value={selectedPoItemId}>
              <SelectTrigger id="po-item-select">
                <SelectValue placeholder="Select a new item..." />
              </SelectTrigger>
              <SelectContent>
                {poItems.length > 0 ? (
                  poItems.map(item => {
                    const productName = getProductName(item);
                    const orderNumber = getOrderNumber(item);
                    return (
                      <SelectItem key={item.id} value={item.id.toString()}>
                        {item.quantity}x {productName}
                        {orderNumber !== 'N/A' && ` (PO: ${orderNumber})`}
                        {' '}({formatCurrency(parseFloat(item.total_price))})
                      </SelectItem>
                    );
                  })
                ) : (
                  <div className="p-4 text-sm text-muted-foreground text-center">
                    No purchase order items available.
                  </div>
                )}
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
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Value of Returned Item:</span>
              <span className="font-semibold text-destructive">-{formatCurrency(returnedValue)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-muted-foreground">Value of New Item:</span>
              <span className="font-semibold text-primary">+{formatCurrency(newValue)}</span>
            </div>
            <div className="flex justify-between items-center py-2 text-lg font-bold">
              <span>Net Financial Impact:</span>
              <span className={priceDifference > 0 ? 'text-destructive' : priceDifference < 0 ? 'text-primary' : ''}>
                {priceDifference > 0 ? '+' : ''}{formatCurrency(priceDifference)}
              </span>
            </div>

            <div className="mt-4 p-4 bg-muted/30 rounded-lg">
              {priceDifference > 0 && (
                <p className="text-sm">
                  ⚠️ <span className="font-medium">Additional payment required:</span> The new item costs{' '}
                  <span className="text-destructive font-bold">{formatCurrency(priceDifference)}</span> more than the returned item.
                  This amount will need to be paid to the supplier.
                </p>
              )}
              {priceDifference < 0 && (
                <p className="text-sm">
                  💰 <span className="font-medium">Net refund due:</span> The new item costs{' '}
                  <span className="text-primary font-bold">{formatCurrency(Math.abs(priceDifference))}</span> less than the returned item.
                  You'll receive this amount back from the supplier.
                </p>
              )}
              {priceDifference === 0 && (
                <p className="text-sm">
                  ✅ <span className="font-medium">Even exchange:</span> The new item's cost matches the refund amount exactly.
                  No additional payment or refund is needed.
                </p>
              )}
            </div>

            {/* Show selected items details */}
            {selectedReturn && (
              <div className="text-sm text-muted-foreground border-t pt-4">
                <p className="font-medium mb-1">Selected Return:</p>
                <p>Return #{selectedReturn.id} - {selectedReturn.order_number}</p>
              </div>
            )}

            {selectedPoItem && (
              <div className="text-sm text-muted-foreground">
                <p className="font-medium mb-1">Selected New Item:</p>
                <p>PO Detail #{selectedPoItem.id} - {getProductName(selectedPoItem)}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="mt-6 flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={() => router.push('/Inventory/returnorexchange/exchanges')}
        >
          Cancel
        </Button>
        <Button
          onClick={handleCreateExchange}
          disabled={isCreating || !selectedReturnId || !selectedPoItemId || eligibleReturns.length === 0}
        >
          {isCreating ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <PlusCircle className="mr-2 h-4 w-4" />
          )}
          Create Exchange
        </Button>
      </div>
    </div>
  );
}