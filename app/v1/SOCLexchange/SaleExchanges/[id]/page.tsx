// File: app/v1/returnorexchange/exchanges/[id]/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, ArrowLeft, ArrowRight, XCircle, CheckCircle, Clock, DollarSign, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";
import { SaleExchange, SaleReturn, ExchangeStatus, PaymentStatus } from "../../types/PRtype";
import { getSaleExchange, getSaleReturn } from "../../actions/PRactions";

const getStatusBadgeConfig = (status: ExchangeStatus) => {
  const config = {
    pending_approval: { 
      variant: "secondary" as const, 
      icon: Clock, 
      label: "Pending Approval",
      className: "bg-yellow-100 text-yellow-800 border-yellow-200"
    },
    approved: { 
      variant: "default" as const, 
      icon: CheckCircle, 
      label: "Approved",
      className: "bg-blue-100 text-blue-800 border-blue-200"
    },
    rejected: { 
      variant: "destructive" as const, 
      icon: XCircle, 
      label: "Rejected",
      className: "bg-red-100 text-red-800 border-red-200"
    },
    processed: { 
      variant: "default" as const, // Changed from "success" to "default"
      icon: CheckCircle, 
      label: "Processed",
      className: "bg-green-100 text-green-800 border-green-200"
    }
  };
  return config[status];
};

const getPaymentStatusBadgeConfig = (paymentStatus: PaymentStatus) => {
  const config = {
    pending: { 
      variant: "secondary" as const, 
      label: "Pending Payment",
      className: "bg-gray-100 text-gray-800 border-gray-200"
    },
    partial: { 
      variant: "outline" as const, 
      label: "Partially Paid",
      className: "bg-orange-100 text-orange-800 border-orange-200"
    },
    paid: { 
      variant: "default" as const, // Changed from "success" to "default"
      label: "Fully Paid",
      className: "bg-green-100 text-green-800 border-green-200"
    },
    overpaid: { 
      variant: "default" as const, 
      label: "Overpaid",
      className: "bg-purple-100 text-purple-800 border-purple-200"
    }
  };
  return config[paymentStatus];
};

// Type guards for better type safety
const isValidExchangeId = (id: unknown): id is number => {
  return typeof id === 'number' && !isNaN(id) && id > 0;
};

const isSaleExchange = (data: unknown): data is SaleExchange => {
  return typeof data === 'object' && data !== null && 'id' in data;
};

const isSaleReturn = (data: unknown): data is SaleReturn => {
  return typeof data === 'object' && data !== null && 'id' in data;
};

export default function ExchangeDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const [exchange, setExchange] = useState<SaleExchange | null>(null);
  const [returnedItem, setReturnedItem] = useState<SaleReturn | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const exchangeId = Number(params.id);

  const fetchDetails = useCallback(async () => {
    if (!isValidExchangeId(exchangeId)) {
      setError("Invalid Exchange ID.");
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);

    try {
      // Get the exchange data
      const exchangeData = await getSaleExchange(exchangeId);
      
      if (!isSaleExchange(exchangeData)) {
        throw new Error("Invalid exchange data received");
      }
      
      setExchange(exchangeData);

      // Get the returned item details
      const returnedData = await getSaleReturn(exchangeData.returned_item_return.id);
      
      if (!isSaleReturn(returnedData)) {
        throw new Error("Invalid return data received");
      }
      
      setReturnedItem(returnedData);

    } catch (err: any) {
      console.error("Error fetching exchange details:", err);
      setError(`Failed to load exchange details: ${err.message || 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  }, [exchangeId]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const StatusBadge = ({ exchange }: { exchange: SaleExchange }) => {
    const config = getStatusBadgeConfig(exchange.status);
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className={`flex items-center gap-1 ${config.className}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const PaymentStatusBadge = ({ exchange }: { exchange: SaleExchange }) => {
    const config = getPaymentStatusBadgeConfig(exchange.payment_status);
    
    return (
      <Badge variant={config.variant} className={`text-xs ${config.className}`}>
        {config.label}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading exchange details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button onClick={() => router.push('/v1/returnorexchange/exchanges')} className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Exchanges
        </Button>
      </div>
    );
  }

  if (!exchange || !returnedItem) {
    return (
      <div className="container mx-auto py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Could not load exchange details.</AlertDescription>
        </Alert>
        <Button onClick={() => router.push('/v1/returnorexchange/exchanges')} className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Exchanges
        </Button>
      </div>
    );
  }

  const returnedValue = parseFloat(returnedItem.total_returned_value);
  // Use price_difference from the exchange data instead of calculating manually
  const priceDifference = parseFloat(exchange.price_difference);

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Customer Exchange #{exchange.id}</h1>
          <p className="text-muted-foreground">
            Created on: {formatDateTime(exchange.exchange_date)}
          </p>
        </div>
        <Button 
          onClick={() => router.push('/v1/returnorexchange/exchanges')} 
          variant="outline"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Exchanges
        </Button>
      </div>

      {/* Status Alert */}
      {exchange.status === 'pending_approval' && (
        <Alert className="bg-yellow-50 border-yellow-200">
          <Clock className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            This exchange is <strong>pending approval</strong>. A manager must approve it before processing.
          </AlertDescription>
        </Alert>
      )}

      {exchange.status === 'approved' && (
        <Alert className="bg-blue-50 border-blue-200">
          <CheckCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            This exchange has been <strong>approved</strong> and is ready to be processed.
          </AlertDescription>
        </Alert>
      )}

      {exchange.status === 'rejected' && exchange.rejection_reason && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Rejection Reason:</strong> {exchange.rejection_reason}
          </AlertDescription>
        </Alert>
      )}

      {/* Exchange Items */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Returned Item */}
        <Card className="h-full border-red-200">
          <CardHeader className="bg-red-50">
            <CardTitle className="text-red-700 flex items-center gap-2">
              <ArrowRight className="h-5 w-5" />
              Item Returned
            </CardTitle>
            <CardDescription>Customer returned this item</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-lg">{returnedItem.product_name}</p>
                <p className="text-sm text-muted-foreground">
                  Invoice: {returnedItem.invoice_number}
                </p>
              </div>
              <Separator />
              <div>
                <p className="font-bold text-xl text-red-600">
                  {formatCurrency(returnedValue)}
                </p>
                <p className="text-xs text-muted-foreground">Refund Value</p>
              </div>
              <div className="text-sm">
                <p><span className="font-medium">Reason:</span> {returnedItem.return_reason}</p>
                <p><span className="font-medium">Customer:</span> {returnedItem.customer_name}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Exchange Arrow */}
        <div className="text-center text-muted-foreground">
          <ArrowRight size={48} className="mx-auto" />
          <p className="text-sm mt-2">Exchange</p>
        </div>

        {/* New Item */}
        <Card className="h-full border-green-200">
          <CardHeader className="bg-green-50">
            <CardTitle className="text-green-700 flex items-center gap-2">
              <ArrowRight className="h-5 w-5" />
              New Item
            </CardTitle>
            <CardDescription>Customer received this item</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-lg">{exchange.new_product}</p>
                <p className="text-sm text-muted-foreground">
                  Invoice: {exchange.new_purchased_item.invoice.invoice_number}
                </p>
              </div>
              <Separator />
              <div>
                <p className="font-bold text-xl text-green-600">
                  {formatCurrency(priceDifference + returnedValue)}
                </p>
                <p className="text-xs text-muted-foreground">Purchase Value</p>
              </div>
              <div className="text-sm">
                <p><span className="font-medium">Customer:</span> {exchange.customer_name}</p>
                {/* Remove quantity display since it's not available in the type */}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Financial Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Financial Summary</CardTitle>
          <CardDescription>
            Price difference and payment status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Price Calculation</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Returned Item Value:</span>
                  <span>{formatCurrency(returnedValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>New Item Value:</span>
                  <span>{formatCurrency(priceDifference + returnedValue)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>Price Difference:</span>
                  <span className={
                    priceDifference > 0 ? "text-red-600" :
                    priceDifference < 0 ? "text-green-600" : "text-blue-600"
                  }>
                    {priceDifference > 0 ? `+${formatCurrency(priceDifference)}` :
                     priceDifference < 0 ? `-${formatCurrency(Math.abs(priceDifference))}` :
                     "Even Exchange"}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Status Information</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span>Exchange Status:</span>
                  <StatusBadge exchange={exchange} />
                </div>
                <div className="flex justify-between items-center">
                  <span>Payment Status:</span>
                  <PaymentStatusBadge exchange={exchange} />
                </div>
                {exchange.amount_paid !== "0.00" && (
                  <div className="flex justify-between">
                    <span>Amount Paid:</span>
                    <span className="font-medium">{formatCurrency(parseFloat(exchange.amount_paid))}</span>
                  </div>
                )}
                {exchange.requires_additional_payment && exchange.status === 'processed' && (
                  <div className="flex justify-between">
                    <span>Remaining Payment:</span>
                    <span className="font-bold text-red-600">
                      {formatCurrency(parseFloat(exchange.remaining_payment))}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-4 border-t">
            {exchange.status === 'approved' && (
              <Button 
                onClick={() => router.push(`/v1/returnorexchange/exchanges/${exchange.id}/process`)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <CheckCircle className="mr-2 h-4 w-4" />
                Process Exchange
              </Button>
            )}

            {exchange.requires_additional_payment && 
             exchange.status === 'processed' && 
             exchange.payment_status !== 'paid' && (
              <Button 
                onClick={() => router.push(`/v1/returnorexchange/exchanges/${exchange.id}/payment`)}
                className="bg-green-600 hover:bg-green-700"
              >
                <DollarSign className="mr-2 h-4 w-4" />
                Process Payment
              </Button>
            )}

            <Button 
              variant="outline"
              onClick={() => router.push(`/v1/returnorexchange/returns/${returnedItem.id}`)}
            >
              View Return Details
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Additional Information */}
      <Card>
        <CardHeader>
          <CardTitle>Additional Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p><span className="font-medium">Created By:</span> {exchange.created_by_email || 'System'}</p>
              <p><span className="font-medium">Created At:</span> {formatDateTime(exchange.exchange_date)}</p>
            </div>
            <div>
              {exchange.approved_by_email && (
                <p><span className="font-medium">Approved By:</span> {exchange.approved_by_email}</p>
              )}
              {exchange.approved_at && (
                <p><span className="font-medium">Approved At:</span> {formatDateTime(exchange.approved_at)}</p>
              )}
            </div>
          </div>
          {exchange.notes && (
            <div className="mt-4 p-3 bg-muted rounded-lg">
              <p className="font-medium mb-1">Notes:</p>
              <p className="text-sm">{exchange.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}