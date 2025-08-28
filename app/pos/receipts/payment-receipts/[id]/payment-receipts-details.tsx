"use client"; // Make sure it is client component now !

import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Printer } from 'lucide-react'
import Link from 'next/link'
import { getPaymentReceiptById } from "../actions/paymentreceiptsactions"
import { formatCurrency, formatDateTime } from '@/lib/utils/utils'
import { useState, useEffect } from 'react'; // Import useState
import PrintPaymentReceipt from './PrintPayment-receipts';
import { API_BASE_URL } from "@/config/defaults";

interface PaymentReceipt {
  id: number
  receipt_number: string
  invoice_number: string
  customer: string
  branch: string
  amount: string
  payment_type_name: string
  issued_by: string
  issued_at: string
  notes: string | null
}

// Extract components from complex strings
const extractName = (str: string) => str.split(' (')[0]
const extractEmail = (str: string) => {
  const match = str.match(/\(([^)]+)\)/)
  return match ? match[1] : ''
}
const extractEmployeeId = (str: string) => {
  const matches = str.match(/\(([^)]+)\)/g)
  return matches && matches.length > 1 ? matches[1].slice(1, -1) : ''
}

interface ReceiptDetailPageProps {
    params: {id: string};
}

export default function ReceiptDetailPage({ params }: ReceiptDetailPageProps) {
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null); // Use useState here
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  useEffect(() => {
    const fetchReceipt = async () => {
      try {
        const fetchedReceipt = await getPaymentReceiptById(Number(params.id));
        if (!fetchedReceipt) {
          notFound();
          return;
        }
        setReceipt(fetchedReceipt);
      } catch (error) {
        console.error('Error fetching receipt:', error);
        notFound();
      }
    };

    fetchReceipt();
  }, [params.id]);

  if (!receipt) {
    return <div>Loading...</div>; // Or a more appropriate loading indicator
  }

  const handlePrintClick = () => {
    setShowPrintPreview(true);
  };

  const handleClosePrintPreview = () => {
    setShowPrintPreview(false);
  };

  return (
    <div className="container mx-auto py-8">
      <div className="mb-4 flex justify-between items-center">
        <Button asChild variant="outline">
          <Link href="/pos/receipts">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Receipts
          </Link>
        </Button>
        <Button onClick={handlePrintClick}>
          <Printer className="mr-2 h-4 w-4" />
          Print Receipt
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl flex justify-between items-center">
            <span>Receipt #{receipt.receipt_number}</span>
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
                <p className="text-lg">{extractName(receipt.customer)}</p>
                <p className="text-sm text-muted-foreground">
                  {receipt.customer.match(/\(Balance: ([^)]+)\)/)?.[1] || ''}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Branch</h3>
                <p className="text-lg">{receipt.branch}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Amount</h3>
                <p className="text-2xl font-bold">{formatCurrency(receipt.amount)}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Payment Method</h3>
                <p className="text-lg">{receipt.payment_type_name}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Issued By</h3>
                <div className="space-y-1">
                  <p className="text-lg">{extractName(receipt.issued_by)}</p>
                  <p className="text-sm text-muted-foreground">{extractEmail(receipt.issued_by)}</p>
                  <p className="text-sm text-muted-foreground">{extractEmployeeId(receipt.issued_by)}</p>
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

      {showPrintPreview && (
        <PrintPaymentReceipt
          params={{ receiptId: params.id }}
          onClose={handleClosePrintPreview}
          API_BASE_URL={API_BASE_URL} // Pass API_BASE_URL as a prop
        />
      )}
    </div>
  );
}