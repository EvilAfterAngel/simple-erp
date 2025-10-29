// app/v1/SOCLexchange/SOCL/[id]/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, XCircle, ArrowLeftRight, ArrowLeft, Check, Ban } from "lucide-react";
import { SaleReturn } from "../../types/PRtype";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast, Toaster } from "sonner";
import { getSaleReturn, processSaleRefund, ProcessRefundPayload, rejectSaleReturn, approveSaleReturn } from "../../actions/PRactions";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";
import DirectRefundModal from "../../components/returns/DirectRefundModal";
import Link from "next/link";
import ReturnStatusBadge from "../../components/returns/ReturnStatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";

// This page is for displaying the details of a SINGLE CUSTOMER SALE RETURN.

export default function SaleReturnDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [saleReturn, setSaleReturn] = useState<SaleReturn | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const returnId = Number(params.id);

  const fetchDetails = useCallback(async () => {
    if (isNaN(returnId)) {
      setError("Invalid Return ID.");
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const data = await getSaleReturn(returnId);
      setSaleReturn(data);
    } catch (err: any) {
      setError(`Failed to load details: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [returnId]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleProcessRefund = async (payload: ProcessRefundPayload) => {
    if (!saleReturn) return;
    setIsActionLoading(true);
    try {
      await processSaleRefund(saleReturn.id, payload);
      toast.success("Refund processed successfully!");
      fetchDetails(); // Re-fetch data to show the new "processed" state
    } catch (err: any) {
      toast.error("Failed to process refund", { description: err.message });
    } finally {
      setIsActionLoading(false);
    }
  };
  
  // --- START: ADDED APPROVAL/REJECTION HANDLERS ---
  const handleApprove = async () => {
    if (!saleReturn) return;
    setIsActionLoading(true);
    try {
      await approveSaleReturn(saleReturn.id);
      toast.success("Return approved successfully!");
      fetchDetails();
    } catch (err: any) {
      toast.error("Failed to approve return", { description: err.message });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!saleReturn) return;
    const reason = prompt("Please provide a reason for rejecting this return:");
    if (!reason || reason.trim() === "") {
        toast.info("Rejection cancelled. A reason is required.");
        return;
    }

    setIsActionLoading(true);
    try {
      await rejectSaleReturn(saleReturn.id, { rejection_reason: reason });
      toast.success("Return rejected successfully!");
      fetchDetails();
    } catch (err: any) {
      toast.error("Failed to reject return", { description: err.message });
    } finally {
      setIsActionLoading(false);
    }
  };
  // --- END: ADDED APPROVAL/REJECTION HANDLERS ---


  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center h-screen flex flex-col justify-center items-center text-destructive">
        <XCircle className="h-10 w-10 mb-4" />
        <CardTitle>Error</CardTitle>
        <CardDescription>{error}</CardDescription>
        <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
      </div>
    );
  }
  
  if (!saleReturn) {
    return <div className="text-center h-screen">Sale Return not found.</div>;
  }

  const { invoice_item, customer_name, invoice_number, return_date, status, notes, total_returned_value, return_reason, rejection_reason } = saleReturn;

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Toaster />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button onClick={() => router.push('/v1/SOCLexchange/SOCL')} variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Customer Return #{saleReturn.id}</h1>
            <p className="text-muted-foreground">Details for return against Invoice {invoice_number}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Item Details</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Quantity Returned</TableHead>
                    <TableHead className="text-right">Total Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>{invoice_item.product.product_name}</TableCell>
                    <TableCell>{invoice_item.product.product_sku || 'N/A'}</TableCell>
                    <TableCell>{invoice_item.quantity}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(parseFloat(total_returned_value))}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Return Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="font-medium">{customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span>Return Date:</span>
                <span>{formatDateTime(return_date)}</span>
              </div>
              <div className="flex justify-between">
                <span>Reason:</span>
                <span className="capitalize">{return_reason.replace(/_/g, " ")}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Status:</span>
                <ReturnStatusBadge status={status} />
              </div>
              {notes && (
                <p className="pt-2 text-muted-foreground border-t">Notes: {notes}</p>
              )}
            </CardContent>
          </Card>

          {/* --- ACTION CARD (UPDATED) --- */}
          
          {/* Action card for PENDING_APPROVAL status */}
          {status === 'pending_approval' && (
            <Card>
              <CardHeader><CardTitle>Manager Approval</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-2">
                 <Button onClick={handleApprove} disabled={isActionLoading}>
                    {isActionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                    Approve
                 </Button>
                 <Button variant="destructive" onClick={handleReject} disabled={isActionLoading}>
                    {isActionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Ban className="mr-2 h-4 w-4" />}
                    Reject
                 </Button>
              </CardContent>
            </Card>
          )}

          {/* Action card for APPROVED status */}
          {status === 'approved' && (
            <Card>
              <CardHeader><CardTitle>Next Steps</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-2">
                <DirectRefundModal
                  saleReturn={saleReturn}
                  onProcessRefund={handleProcessRefund}
                  isLoading={isActionLoading}
                />
                <Button asChild variant="outline">
                  <Link href={`/v1/returnorexchange/exchanges/create?returnId=${saleReturn.id}`}>
                    <ArrowLeftRight className="h-4 w-4 mr-2" />
                    Create Exchange
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Action card for PROCESSED status */}
          {status === 'processed' && (
            <Card>
              <CardHeader><CardTitle>Next Steps</CardTitle></CardHeader>
              <CardContent>
                <Button asChild variant="default" className="w-full">
                  <Link href={`/v1/returnorexchange/exchanges/create?returnId=${saleReturn.id}`}>
                    <ArrowLeftRight className="h-4 w-4 mr-2" />
                    Create Exchange For This Item
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Alert for REJECTED status */}
          {status === 'rejected' && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <CardTitle>Return Rejected</CardTitle>
              <AlertDescription>
                {rejection_reason ? `Reason: ${rejection_reason}` : "This return request has been rejected."}
              </AlertDescription>
            </Alert>
          )}

        </div>
      </div>
    </div>
  );
}