// app/(protected)/Sale/test/page.tsx

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, DollarSign, ReceiptText } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// --- Your Mock Data ---
const mockRefundReceiptData = {
  "id": 1,
  "receipt_number": "REF-251114-054005-001",
  "invoice_number": "1311251343SRH-001",
  "customer": "ivo iqbal (Balance: -52.50)",
  "branch": "Show Room Hatirpool",
  "amount": "6.60",
  "payment_type_name": "Cash",
  "refund_method": "cash",
  "issued_by": "S I (admin@admin.com) (EMP001)",
  "issued_at": "2025-11-14T11:40:05.137657+06:00",
  "notes": "Refund from Exchange #2\nReason: Item was damaged."
};

// --- Dynamically import the Actions Component ---
const ReceiptActions = dynamic(() => import('./ReceiptActions'), {
  ssr: false,
  loading: () => <Button variant="outline" disabled>Loading...</Button>,
});

// --- Utility Functions --- (copied for display purposes)
const formatDateTime = (dateString: string) => new Date(dateString).toLocaleString();
const formatCurrency = (amount: string) => `$${parseFloat(amount).toFixed(2)}`;
const parseCustomerString = (customerString: string) => ({ name: customerString.split(' (')[0] });
const parseIssuedByString = (issuedByString: string) => ({ name: issuedByString.split(' (')[0] });

export default function TestReceiptPage() {
  const [receipt, setReceipt] = useState<any | null>(null);

  useEffect(() => {
    setReceipt(mockRefundReceiptData);
  }, []);

  if (!receipt) {
    return <div>Loading receipt details...</div>;
  }

  const customerDetails = parseCustomerString(receipt.customer);
  const issuedByDetails = parseIssuedByString(receipt.issued_by);

  return (
    <div className="container mx-auto py-8">
      <div className="mb-4 flex justify-between items-center">
        <Button asChild variant="outline">
          <Link href="/Sale"><ArrowLeft className="mr-2 h-4 w-4" />Back to Sales</Link>
        </Button>
        <ReceiptActions receipt={receipt} />
      </div>
      <Card>
        <CardHeader><CardTitle>Receipt Details</CardTitle></CardHeader>
        <CardContent>
          <p><strong>Receipt #:</strong> {receipt.receipt_number}</p>
          <p><strong>Customer:</strong> {customerDetails.name}</p>
          <p><strong>Amount:</strong> {formatCurrency(receipt.amount)}</p>
          {/* Add more details as needed */}
        </CardContent>
      </Card>
    </div>
  );
}