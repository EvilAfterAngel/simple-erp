"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, XCircle, CheckCircle, Banknote, ArrowLeftRight } from "lucide-react";
import { PurchaseReturn, PurchaseReturnStatus } from "../../types/PRtype";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast, Toaster } from "sonner";
import { getPurchaseReturn, processDirectRefund, approvePurchaseReturn, DirectRefundPayload } from "../../actions/PRactions";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import DirectRefundModal from "../../components/returns/DirectRefundModal";
import CreateExchangeModal from "../../components/exchanges/CreateExchangeModal";

const getStatusBadgeVariant = (status: PurchaseReturn["status"]) => {
  switch (status) {
    case PurchaseReturnStatus.APPROVED: return "default";
    case PurchaseReturnStatus.PENDING_CLAIM: return "secondary";
    case PurchaseReturnStatus.REJECTED: return "destructive";
    case PurchaseReturnStatus.PROCESSED: return "outline";
    default: return "secondary";
  }
};

export default function PurchaseReturnDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [pr, setPr] = useState<PurchaseReturn | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const returnId = Number(params.id);

  const fetchDetails = useCallback(async () => {
    if (isNaN(returnId)) {
      setError("Invalid Purchase Return ID.");
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const data = await getPurchaseReturn(returnId);
      setPr(data);
    } catch (err: any) {
      setError(`Failed to load details: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [returnId]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);
  
  // Handle approve action
  const handleApprove = async () => {
    if (!pr) return;
    setIsActionLoading(true);
    try {
      await approvePurchaseReturn(pr.id);
      toast.success("Return claim approved successfully!");
      fetchDetails();
    } catch (err: any) {
      toast.error("Failed to approve claim", { description: err.message });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSuccess = () => {
    fetchDetails(); // Re-fetch data to show updated state
    // For exchange success, we also want to redirect
    setTimeout(() => {
        router.push('/Inventory/returnorexchange/exchanges');
        router.refresh();
    }, 1500);
  };

  const handleProcessRefund = async (payload: DirectRefundPayload) => {
    if (!pr) return false;
    setIsActionLoading(true);
    try {
        await processDirectRefund(pr.id, payload);
        toast.success("Direct refund processed successfully!");
        fetchDetails();
        return true;
    } catch (err: any) {
        toast.error("Failed to process refund", { description: err.message });
        return false;
    } finally {
        setIsActionLoading(false);
    }
  };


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
      <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
    </div>
  );
  
  if (!pr) return (
    <div className="text-center h-screen flex flex-col justify-center items-center">
      <CardTitle>Purchase Return not found.</CardTitle>
      <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
    </div>
  );

  const totalReturnValue = pr.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0);

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 p-4">
      <Toaster />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Purchase Return #{pr.id}</h1>
          <p className="text-muted-foreground">Claim against PO {pr.order_number}</p>
        </div>
        <Button onClick={() => router.push('/Inventory/returnorexchange')} variant="outline">
          Back to List
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                  <CardTitle>Claim Details</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Product</TableHead>
                            <TableHead>Quantity</TableHead>
                            <TableHead>Reason</TableHead>
                            <TableHead className="text-right">Value</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                        {pr.details.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell>{item.product_name}</TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="capitalize">
                                  {item.reason_display}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                {formatCurrency(parseFloat(item.total_value))}
                              </TableCell>
                            </TableRow>
                        ))}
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
                <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Supplier:</span> 
                      <span className="font-medium">{pr.supplier_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Return Date:</span> 
                      <span>{formatDate(pr.created_at)}</span> {/* Fixed: changed from return_date */}
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Status:</span>
                      <Badge variant={getStatusBadgeVariant(pr.status)} className="capitalize">
                        {pr.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Claim Value:</span> 
                      <span className="font-medium">{formatCurrency(totalReturnValue)}</span>
                    </div>
                    {pr.notes && (
                      <p className="pt-2 text-muted-foreground">
                        Notes: {pr.notes}
                      </p>
                    )}
                </CardContent>
            </Card>
            
            {/* --- FIXED ACTION CARD --- */}
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {/* PENDING CLAIM: Show Approve button */}
                {pr.status === PurchaseReturnStatus.PENDING_CLAIM && (
                  <Button 
                    onClick={handleApprove}
                    disabled={isActionLoading}
                    className="w-full"
                  >
                    {isActionLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="mr-2 h-4 w-4" />
                    )}
                    Approve Claim
                  </Button>
                )}

                {/* APPROVED: Show both Exchange and Refund options */}
                {pr.status === PurchaseReturnStatus.APPROVED && (
                  <>
                    <CreateExchangeModal 
                      purchaseReturn={pr} 
                      onSuccess={handleSuccess} 
                    />
                    <p className="text-xs text-muted-foreground text-center -mt-2">
                      or
                    </p>
                    <DirectRefundModal 
                      purchaseReturn={pr}
                      onProcessRefund={handleProcessRefund}
                      isLoading={isActionLoading}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Choose to either exchange the items or process a direct refund.
                    </p>
                  </>
                )}

                {/* PROCESSED: Show info message */}
                {pr.status === PurchaseReturnStatus.PROCESSED && (
                  <div className="text-center p-4 bg-muted/30 rounded-lg">
                    <p className="text-sm text-muted-foreground">
                      This return has been processed. No further actions available.
                    </p>
                  </div>
                )}

                {/* REJECTED: Show info message */}
                {pr.status === PurchaseReturnStatus.REJECTED && (
                  <div className="text-center p-4 bg-destructive/10 rounded-lg">
                    <p className="text-sm text-destructive">
                      This return claim was rejected by the supplier.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}