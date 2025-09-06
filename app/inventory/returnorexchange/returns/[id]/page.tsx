//app\inventory\returnorexchange\returns\[id]\page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, CheckCircle, HandCoins, XCircle } from "lucide-react";
import { PurchaseReturn } from "../../types/PRtype";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast, Toaster } from "sonner";
import { approvePurchaseReturn, getPurchaseReturn, processDirectRefund, DirectRefundPayload } from "../../actions/PRactions";
import { formatCurrency } from "@/lib/utils/utils";
import DirectRefundModal from "../../components/returns/DirectRefundModal";
import PurchaseExchangeCreate from "../../components/exchanges/page";


// This page now combines all detail and action logic for a single Purchase Return.

const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

const getStatusBadgeVariant = (status: PurchaseReturn["status"]) => {
  switch (status) {
    case "approved": return "default";
    case "pending_claim": return "secondary";
    case "rejected": return "destructive";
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
  
  const handleSuccess = () => {
    fetchDetails(); // Re-fetch data to show updated state
    // For exchange success, we also want to redirect
    setTimeout(() => {
        router.push('/inventory/returnorexchange/exchanges');
        router.refresh(); // Ensure layout re-fetches server-side data if needed
    }, 1500);
  };

  const handleApproveClaim = async () => {
    if (!pr || pr.status !== "pending_claim") return;
    setIsActionLoading(true);
    try {
      await approvePurchaseReturn(pr.id);
      toast.success("Supplier Credit issued successfully!");
      fetchDetails();
    } catch (err: any) {
      toast.error(`Failed to approve claim: ${err.message}`);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleProcessRefund = async (payload: DirectRefundPayload) => {
    if (!pr) return;
    setIsActionLoading(true);
    try {
        await processDirectRefund(pr.id, payload);
        toast.success("Direct refund processed successfully!");
        fetchDetails();
        return true; // Signal success to close modal
    } catch (err: any) {
        toast.error("Failed to process refund", { description: err.message });
        return false; // Signal failure
    } finally {
        setIsActionLoading(false);
    }
  };


  if (isLoading) return <div className="flex justify-center items-center h-screen"><Loader2 className="h-10 w-10 animate-spin" /></div>;
  if (error) return <div className="text-center h-screen flex flex-col justify-center items-center text-destructive"><XCircle className="h-10 w-10 mb-4" /><CardTitle>Error</CardTitle><CardDescription>{error}</CardDescription><Button onClick={() => router.back()} className="mt-4">Go Back</Button></div>;
  if (!pr) return <div className="text-center h-screen">Purchase Return not found.</div>;

  const totalReturnValue = pr.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0);

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 p-4">
      <Toaster />
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-3xl font-bold">Purchase Return #{pr.id}</h1><p className="text-muted-foreground">Claim against PO {pr.order_number}</p></div>
        <Button onClick={() => router.push('/inventory/returnorexchange')} variant="outline">Back to List</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
            <Card>
                <CardHeader><CardTitle>Claim Details</CardTitle></CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Quantity</TableHead><TableHead>Reason</TableHead><TableHead className="text-right">Value</TableHead></TableRow></TableHeader>
                        <TableBody>
                        {pr.details.map((item) => (
                            <TableRow key={item.id}><TableCell>{item.product_name}</TableCell><TableCell>{item.quantity}</TableCell><TableCell><Badge variant="outline" className="capitalize">{item.reason_display}</Badge></TableCell><TableCell className="text-right">{formatCurrency(parseFloat(item.total_value))}</TableCell></TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
        <div className="space-y-6">
            <Card>
                <CardHeader><CardTitle>Return Summary</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between"><span>Supplier:</span> <span className="font-medium">{pr.supplier_name}</span></div>
                    <div className="flex justify-between"><span>Return Date:</span> <span>{formatDate(pr.return_date)}</span></div>
                    <div className="flex justify-between items-center"><span>Status:</span><Badge variant={getStatusBadgeVariant(pr.status)} className="capitalize">{pr.status.replace(/_/g, " ")}</Badge></div>
                    <div className="flex justify-between"><span>Claim Value:</span> <span className="font-medium">{formatCurrency(totalReturnValue)}</span></div>
                    {pr.notes && <p className="pt-2 text-muted-foreground">Notes: {pr.notes}</p>}
                </CardContent>
            </Card>
            
            {/* --- ACTION CARD --- */}
            {pr.status === 'pending_claim' || pr.status === 'approved' ? (
              <Card>
                <CardHeader><CardTitle>Actions</CardTitle></CardHeader>
                <CardContent className="flex flex-col gap-2">
                  {pr.status === 'pending_claim' && (
                    <>
                      <Button onClick={handleApproveClaim} disabled={isActionLoading} variant="outline">
                        {isActionLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                        Approve as Supplier Credit
                      </Button>
                      <DirectRefundModal 
                        purchaseReturn={pr}
                        onProcessRefund={handleProcessRefund}
                        isLoading={isActionLoading}
                      />
                    </>
                  )}
                  {pr.status === 'approved' && (
                    <>
                       <PurchaseExchangeCreate purchaseReturn={pr} onSuccess={handleSuccess} />
                       <p className="text-xs text-muted-foreground mt-1">Record a new item received from the supplier for this return.</p>
                    </>
                  )}
                </CardContent>
              </Card>
            ) : null}
        </div>
      </div>
    </div>
  );
}