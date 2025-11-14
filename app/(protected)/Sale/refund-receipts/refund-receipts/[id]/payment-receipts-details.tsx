// app\(protected)\Sale\refund-receipts\refund-receipts\[id]\page.tsx

"use client";

import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Printer, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { getRefundReceiptById } from "../actions/refundreceiptsactions"
import { formatCurrency, formatDateTime } from '@/lib/utils/utils'
import { useState, useEffect } from 'react';
// import PrintRefundReceipt from '../refund-payment-receipts-list'; // Commented out for now
import type { RefundReceipt } from '../types/refundreceiptstypes';
import { Skeleton } from '@/components/ui/skeleton';

const extractName = (str: string) => str.split(' (')[0];
const extractEmail = (str: string) => {
  const match = str.match(/\(([^)]+)\)/);
  return match ? match[1] : '';
};
const extractEmployeeId = (str: string) => {
  const matches = str.match(/\(([^)]+)\)/g);
  return matches && matches.length > 1 ? matches[1].slice(1, -1) : '';
};

const ReceiptDetailPageSkeleton = () => (
    <div className="container mx-auto py-8 animate-pulse">
        <div className="mb-4 flex justify-between items-center">
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-32" />
        </div>
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <Skeleton className="h-8 w-1/3" />
                    <Skeleton className="h-6 w-1/4" />
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-6">
                        <div className="space-y-1"><Skeleton className="h-4 w-24" /><Skeleton className="h-7 w-48" /></div>
                        <div className="space-y-1"><Skeleton className="h-4 w-20" /><Skeleton className="h-7 w-40" /><Skeleton className="h-4 w-32" /></div>
                        <div className="space-y-1"><Skeleton className="h-4 w-16" /><Skeleton className="h-7 w-36" /></div>
                    </div>
                    <div className="space-y-6">
                        <div className="space-y-1"><Skeleton className="h-4 w-20" /><Skeleton className="h-9 w-32" /></div>
                        <div className="space-y-1"><Skeleton className="h-4 w-36" /><Skeleton className="h-7 w-28" /></div>
                        <div className="space-y-1"><Skeleton className="h-4 w-32" /><Skeleton className="h-7 w-40" /></div>
                        <div className="space-y-1"><Skeleton className="h-4 w-24" /><Skeleton className="h-7 w-32" /><Skeleton className="h-4 w-40" /></div>
                    </div>
                </div>
                <div className="mt-6 pt-6 border-t">
                    <Skeleton className="h-4 w-16 mb-2" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-2/3 mt-2" />
                </div>
            </CardContent>
        </Card>
    </div>
);

interface ReceiptDetailPageProps {
    params: {id: string};
}

export default function RefundReceiptDetailPage({ params }: ReceiptDetailPageProps) {
  const [receipt, setReceipt] = useState<RefundReceipt | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showPrintPreview, setShowPrintPreview] = useState(false); // State for print preview

  useEffect(() => {
    const fetchReceipt = async () => {
      setIsLoading(true);
      try {
        const fetchedReceipt = await getRefundReceiptById(Number(params.id));
        setReceipt(fetchedReceipt);
      } catch (error) {
        console.error('Error fetching refund receipt:', error);
        setReceipt(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReceipt();
  }, [params.id]);
  
  if (isLoading) {
    return <ReceiptDetailPageSkeleton />;
  }

  if (!receipt) {
    notFound();
    return null; // Render nothing while redirecting
  }

  const getCustomerDisplay = (customer: string) => {
    return {
      name: extractName(customer),
      balance: customer.match(/\(Balance: ([^)]+)\)/)?.[1] || ''
    };
  };

  const getIssuedByDisplay = (issuedBy: string) => {
    if (!issuedBy) return { name: 'N/A', email: '', employeeId: '' };
    
    return {
      name: extractName(issuedBy),
      email: extractEmail(issuedBy),
      employeeId: extractEmployeeId(issuedBy)
    };
  };

  // // Functionality for printing (commented out for now)
  // const handlePrintClick = () => {
  //   setShowPrintPreview(true);
  // };

  // const handleClosePrintPreview = () => {
  //   setShowPrintPreview(false);
  // };

  const customerDisplay = getCustomerDisplay(receipt.customer);
  const issuedByDisplay = getIssuedByDisplay(receipt.issued_by);

  return (
    <div className="container mx-auto py-8">
      <div className="mb-4 flex justify-between items-center">
        <Button asChild variant="outline">
          <Link href="/Sale/refund-receipts/refund-receipts">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Refund Receipts
          </Link>
        </Button>
        {/* Button for printing is commented out */}
        {/* <Button onClick={handlePrintClick}>
          <Printer className="mr-2 h-4 w-4" />
          Print Refund Receipt
        </Button> */}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl flex justify-between items-center">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-6 w-6 text-orange-500" />
              <span>Refund Receipt #{receipt.receipt_number}</span>
            </div>
            <span className="text-lg font-normal text-muted-foreground">
              {formatDateTime(receipt.issued_at)}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Invoice Number</h3>
                <p className="text-lg">{receipt.invoice_number}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Customer</h3>
                <p className="text-lg">{customerDisplay.name}</p>
                {customerDisplay.balance && (
                  <p className="text-sm text-muted-foreground">
                    Balance: {customerDisplay.balance}
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Branch</h3>
                <p className="text-lg">{receipt.branch}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Refund Amount</h3>
                <p className="text-2xl font-bold text-red-600">-{formatCurrency(receipt.amount)}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Refund Method</h3>
                <p className="text-lg capitalize">{receipt.refund_method.replace('_', ' ')}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Original Payment Type</h3>
                <p className="text-lg">{receipt.payment_type_name}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Issued By</h3>
                <div className="space-y-1">
                  <p className="text-lg">{issuedByDisplay.name}</p>
                  {issuedByDisplay.email && (
                    <p className="text-sm text-muted-foreground">{issuedByDisplay.email}</p>
                  )}
                  {issuedByDisplay.employeeId && (
                    <p className="text-sm text-muted-foreground">{issuedByDisplay.employeeId}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {receipt.notes && (
            <div className="mt-6 pt-6 border-t">
              <h3 className="text-sm font-medium text-muted-foreground">Notes</h3>
              <p className="text-lg whitespace-pre-wrap">{receipt.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* This component is commented out for now */}
      {/* {showPrintPreview && (
        <PrintRefundReceipt
          params={{ receiptId: params.id }}
          onClose={handleClosePrintPreview}
        />
      )} */}
    </div>
  );
}