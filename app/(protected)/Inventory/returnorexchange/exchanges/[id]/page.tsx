// app/(protected)/Inventory/returnorexchange/exchanges/[id]/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, ArrowLeft, ArrowRight, XCircle, TrendingUp, TrendingDown, Minus, ShieldX } from "lucide-react";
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
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";


const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export default function PurchaseExchangeDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { can, loading: authLoading } = useAuth();

  const [exchange, setExchange] = useState<PurchaseExchange | null>(null);
  const [returnedItem, setReturnedItem] = useState<PurchaseReturn | null>(null);
  const [newItem, setNewItem] = useState<PurchaseOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const exchangeId = Number(params.id);

  // Permission checks
  const canView = can('view');

  const fetchDetails = useCallback(async () => {
    if (!canView) {
      setIsLoading(false);
      return;
    }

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

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to load details: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [exchangeId, canView]);

  useEffect(() => {
    if (!authLoading) {
      fetchDetails();
    }
  }, [fetchDetails, authLoading]);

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
              You do not have permission to view purchase exchange details.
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
    <div className="text-center h-screen flex flex-col justify-center items-center text-destructive">
      <XCircle className="h-10 w-10 mb-4" />
      <CardTitle>Error</CardTitle>
      <CardDescription>{error}</CardDescription>
      <Button onClick={() => router.back()} className="mt-4">
        Go Back
      </Button>
    </div>
  );

  if (!exchange || !returnedItem || !newItem) return (
    <div className="text-center h-screen flex flex-col justify-center items-center">
      <CardTitle>Could not load complete exchange details.</CardTitle>
      <Button onClick={() => router.back()} className="mt-4">
        Go Back
      </Button>
    </div>
  );

  const returnedValue = returnedItem.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0);
  const newValue = parseFloat(newItem.total_price);
  const priceDifference = newValue - returnedValue;

  // Access product and order details correctly
  const newItemProductName = (newItem as any).product?.product_name || 'Unknown Product';
  const newItemOrderNumber = (newItem as any).purchase_order?.order_number || 'N/A';

  return (
    <div className="w-full max-w-4xl mx-auto mt-8 p-4 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Purchase Exchange #{exchange.id}</h1>
          <p className="text-muted-foreground mt-1">
            Exchanged on {formatDate(exchange.created_at)}
          </p>
          {exchange.branch_name && (
            <p className="text-sm text-muted-foreground mt-1">
              Branch: {exchange.branch_name}
            </p>
          )}
          {exchange.supplier_name && (
            <p className="text-sm text-muted-foreground mt-1">
              Supplier: {exchange.supplier_name}
            </p>
          )}
          {/* View-only indicator for users without edit permission */}
          {!can('edit') && (
            <p className="text-sm text-amber-600 mt-2 flex items-center gap-1">
              <ShieldX className="h-3 w-3" />
              View Only Mode
            </p>
          )}
        </div>
        <Button
          onClick={() => router.push('/Inventory/returnorexchange/exchanges')}
          variant="outline"
          className="shrink-0"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to List
        </Button>
      </div>

      {/* Exchange Flow Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {/* Item Returned Card */}
        <Card className="h-full border-destructive/20 hover:border-destructive/40 transition-colors">
          <CardHeader className="pb-3">
            <CardTitle className="text-destructive flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-destructive" />
              Item Returned
            </CardTitle>
            <CardDescription>Sent back to supplier</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {returnedItem.details.map((detail, index) => (
                <div key={index} className="text-sm">
                  <span className="font-medium">{detail.quantity}x</span>{' '}
                  <span>{detail.product_name}</span>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Reason: {detail.reason_display}
                  </div>
                </div>
              ))}
              <Separator className="my-2" />
              <div>
                <p className="text-xs text-muted-foreground">From PO</p>
                <p className="font-medium text-sm">{returnedItem.order_number}</p>
              </div>
              <div className="pt-2">
                <p className="text-2xl font-bold text-destructive">
                  {formatCurrency(returnedValue)}
                </p>
                <p className="text-xs text-muted-foreground">Return Value</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Arrow Icon - Hidden on mobile */}
        <div className="hidden md:flex items-center justify-center text-muted-foreground">
          <ArrowRight size={48} className="animate-pulse" />
        </div>

        {/* Mobile Arrow - Shown only on mobile */}
        <div className="flex md:hidden justify-center text-muted-foreground">
          <ArrowRight size={32} className="rotate-90" />
        </div>

        {/* New Item Received Card */}
        <Card className="h-full border-primary/20 hover:border-primary/40 transition-colors">
          <CardHeader className="pb-3">
            <CardTitle className="text-primary flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary" />
              New Item Received
            </CardTitle>
            <CardDescription>Received from supplier</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <span className="font-medium">{newItem.quantity}x</span>{' '}
                <span>{newItemProductName}</span>
              </div>
              <Separator className="my-2" />
              <div>
                <p className="text-xs text-muted-foreground">On PO</p>
                <p className="font-medium text-sm">{newItemOrderNumber}</p>
              </div>
              <div className="pt-2">
                <p className="text-2xl font-bold text-primary">
                  {formatCurrency(newValue)}
                </p>
                <p className="text-xs text-muted-foreground">Purchase Value</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Financial Summary Card - IMPROVED DESIGN */}
      <Card className="mt-6 overflow-hidden">
        <CardHeader className="bg-muted/50 pb-4">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Financial Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          {/* Price Difference Display */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-lg bg-card border">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Price Difference</p>
              <div className="flex items-center gap-2">
                {priceDifference === 0 ? (
                  <>
                    <Minus className="h-5 w-5 text-muted-foreground" />
                    <span className="text-lg font-semibold">Even Exchange</span>
                  </>
                ) : priceDifference > 0 ? (
                  <>
                    <TrendingUp className="h-5 w-5 text-destructive" />
                    <span className="text-lg font-semibold text-destructive">
                      Additional Payment Required
                    </span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-5 w-5 text-primary" />
                    <span className="text-lg font-semibold text-primary">
                      Net Refund Issued
                    </span>
                  </>
                )}
              </div>
            </div>
            <Badge
              variant={priceDifference === 0 ? "secondary" : priceDifference > 0 ? "destructive" : "default"}
              className="text-base px-4 py-1"
            >
              {priceDifference === 0
                ? formatCurrency(0)
                : formatCurrency(Math.abs(priceDifference))
              }
            </Badge>
          </div>

          {/* Explanation Text */}
          <div className="mt-4 p-4 bg-muted/30 rounded-lg">
            <p className="text-sm">
              {priceDifference === 0 ? (
                "This was an even exchange. The value of the new item was equal to the refund for the returned item."
              ) : priceDifference > 0 ? (
                <>An additional payment of <span className="font-bold text-destructive">{formatCurrency(priceDifference)}</span> was required as the new item was more expensive than the returned item.</>
              ) : (
                <>A net refund of <span className="font-bold text-primary">{formatCurrency(Math.abs(priceDifference))}</span> was issued as the new item was less expensive than the returned item.</>
              )}
            </p>
          </div>

          {/* Status and Metadata */}
          <div className="mt-6 flex flex-wrap gap-6 text-sm">
            <div>
              <p className="text-muted-foreground">Exchange Status</p>
              <Badge
                variant={exchange.exchanged ? 'default' : 'secondary'}
                className="mt-1"
              >
                {exchange.exchanged ? "Completed" : "Processing"}
              </Badge>
            </div>
            <div>
              <p className="text-muted-foreground">Created By</p>
              <p className="font-medium mt-1">{exchange.created_by_email || 'System'}</p>
              <p className="text-xs text-muted-foreground">{formatDate(exchange.created_at)}</p>
            </div>

            {exchange.updated_by_email && (
              <div>
                <p className="text-muted-foreground">Last Updated By</p>
                <p className="font-medium mt-1">{exchange.updated_by_email}</p>
                <p className="text-xs text-muted-foreground">{formatDate(exchange.updated_at)}</p>
              </div>
            )}

            <div>
              <p className="text-muted-foreground">Exchange ID</p>
              <p className="font-medium mt-1">#{exchange.id}</p>
            </div>
          </div>

          {/* Audit Information - Shows when record was soft deleted if applicable */}
          {exchange.deleted_at && (
            <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
              <p className="text-sm text-red-600 dark:text-red-400">
                <span className="font-medium">Archived:</span> This exchange was archived on {formatDate(exchange.deleted_at)}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Back to Top Button - Optional */}
      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          Back to Top
        </Button>
      </div>
    </div>
  );
}