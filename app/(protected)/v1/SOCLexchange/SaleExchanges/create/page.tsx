// File: app/v1/returnorexchange/exchanges/create/page.tsx
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, PlusCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils/utils";
import { SaleReturn } from "../../types/PRtype";

import { InvoiceItemForExchange } from "@/app/(protected)/v1/invoice/types/invoiceType";
import { createSaleExchange, getSaleReturns, searchInvoiceItemsForExchange } from "../../actions/PRactions";

export default function CreateSaleExchangePage() {
  const router = useRouter();

  const [returns, setReturns] = useState<SaleReturn[]>([]);
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItemForExchange[]>([]);
  
  const [selectedReturnId, setSelectedReturnId] = useState<string>("");
  const [selectedInvoiceItemId, setSelectedInvoiceItemId] = useState<string>("");

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      try {
        const returnsResponse = await getSaleReturns(1, 100, '', 'processed', 'all');
        const returnsData = returnsResponse.results.filter(
          returnItem => returnItem.status === 'processed' && returnItem.can_process_refund
        );
        const invoiceItemsData = await searchInvoiceItemsForExchange('');
        
        setReturns(returnsData);
        setInvoiceItems(invoiceItemsData);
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

  const selectedInvoiceItem = useMemo(() => {
    return invoiceItems.find(item => item.id.toString() === selectedInvoiceItemId);
  }, [invoiceItems, selectedInvoiceItemId]);

  const returnedValue = useMemo(() => {
    if (!selectedReturn) return 0;
    return parseFloat(selectedReturn.total_returned_value);
  }, [selectedReturn]);

  const newValue = useMemo(() => {
    if (!selectedInvoiceItem) return 0;
    return parseFloat(selectedInvoiceItem.total_price);
  }, [selectedInvoiceItem]);

  const priceDifference = useMemo(() => newValue - returnedValue, [newValue, returnedValue]);

  const handleCreateExchange = async () => {
    if (!selectedReturnId || !selectedInvoiceItemId) {
      toast.error("Please select both a returned item and a new item.");
      return;
    }

    if (!selectedReturn) {
      toast.error("Selected return not found.");
      return;
    }

    setIsCreating(true);
    try {
      const exchangeData = {
        returned_item_return: parseInt(selectedReturnId),
        new_purchased_item: parseInt(selectedInvoiceItemId),
        notes: `Exchange created for return #${selectedReturnId}`
      };
      
      const created = await createSaleExchange(exchangeData);
      toast.success(`Exchange #${created.id} created successfully!`);
      router.push(`/v1/returnorexchange/exchanges/${created.id}`);

    } catch (err: any) {
      console.error("Error creating exchange:", err);
      toast.error(`Failed to create exchange: ${err.message}`);
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center text-destructive">{error}</div>
        <Button onClick={() => router.push('/v1/returnorexchange/exchanges')} className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Exchanges
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Create New Sale Exchange</h1>
          <p className="text-muted-foreground">Select items to process an exchange.</p>
        </div>
        <Button onClick={() => router.push('/v1/returnorexchange/exchanges')} variant="outline">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Exchanges
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Returned Item Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Item to Return</CardTitle>
            <CardDescription>Select a processed return to exchange.</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="return-select">Sale Returns</Label>
            <Select onValueChange={setSelectedReturnId} value={selectedReturnId}>
              <SelectTrigger id="return-select">
                <SelectValue placeholder="Select a returned item..." />
              </SelectTrigger>
              <SelectContent>
                {returns.map(returnItem => (
                  <SelectItem key={returnItem.id} value={returnItem.id.toString()}>
                    Return #{returnItem.id} - {returnItem.product_name} ({formatCurrency(parseFloat(returnItem.total_returned_value))})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {selectedReturn && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <p className="font-semibold">{selectedReturn.product_name}</p>
                <p className="text-sm">Invoice: {selectedReturn.invoice_number}</p>
                <p className="text-sm">Customer: {selectedReturn.customer_name}</p>
                <p className="text-sm">Reason: {selectedReturn.return_reason}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* New Item Selection */}
        <Card>
          <CardHeader>
            <CardTitle>New Item to Purchase</CardTitle>
            <CardDescription>Select a new invoice item to receive.</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="invoice-item-select">Invoice Items</Label>
            <Select onValueChange={setSelectedInvoiceItemId} value={selectedInvoiceItemId}>
              <SelectTrigger id="invoice-item-select">
                <SelectValue placeholder="Select a new item..." />
              </SelectTrigger>
              <SelectContent>
                {invoiceItems.map(item => (
                  <SelectItem key={item.id} value={item.id.toString()}>
                    {item.product.product_name} - {formatCurrency(parseFloat(item.total_price))} (Invoice: {item.invoice.invoice_number})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {selectedInvoiceItem && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <p className="font-semibold">{selectedInvoiceItem.product.product_name}</p>
                <p className="text-sm">Invoice: {selectedInvoiceItem.invoice.invoice_number}</p>
                <p className="text-sm">Customer: {selectedInvoiceItem.invoice.customer.customer_name}</p>
                <p className="text-sm">Quantity: {selectedInvoiceItem.quantity}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Exchange Summary */}
      {selectedReturnId && selectedInvoiceItemId && (
        <Card>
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
              <span className={
                priceDifference > 0 ? "text-red-600" :
                priceDifference < 0 ? "text-green-600" : "text-blue-600"
              }>
                {priceDifference > 0 ? `+${formatCurrency(priceDifference)}` :
                 priceDifference < 0 ? `-${formatCurrency(Math.abs(priceDifference))}` :
                 formatCurrency(0)}
              </span>
            </div>
            
            {priceDifference > 0 && (
              <p className="text-sm text-muted-foreground">
                Customer will need to pay an additional {formatCurrency(priceDifference)}.
              </p>
            )}
            {priceDifference < 0 && (
              <p className="text-sm text-muted-foreground">
                Customer will receive a credit of {formatCurrency(Math.abs(priceDifference))}.
              </p>
            )}
            {priceDifference === 0 && (
              <p className="text-sm text-muted-foreground">
                This is an even exchange - no additional payment required.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action Button */}
      <div className="flex justify-end gap-4">
        <Button 
          variant="outline" 
          onClick={() => router.push('/v1/returnorexchange/exchanges')}
        >
          Cancel
        </Button>
        <Button 
          onClick={handleCreateExchange} 
          disabled={isCreating || !selectedReturnId || !selectedInvoiceItemId}
          className="bg-blue-600 hover:bg-blue-700"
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