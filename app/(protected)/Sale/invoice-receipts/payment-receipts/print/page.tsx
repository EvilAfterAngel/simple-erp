// frontend/erp/app/(protected)/Sale/invoice-receipts/payment-receipts/print/page.tsx

"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ReceiptDocument } from '../ReceiptDocument';
import { getPaymentReceiptById } from '../actions/paymentreceiptsactions';
import { PaymentReceipt } from '../types/paymentreceiptstypes';

// Dynamically import the PDFViewer to prevent SSR issues
const PDFViewer = dynamic(
  () => import('@react-pdf/renderer').then((mod) => mod.PDFViewer),
  { 
    ssr: false,
    loading: () => <p style={{ textAlign: 'center', marginTop: '2rem' }}>Loading PDF Preview...</p>
  }
);

export default function PrintPage() {
  const searchParams = useSearchParams();
  const receiptId = searchParams.get('id');
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (receiptId) {
      getPaymentReceiptById(Number(receiptId))
        .then(data => setReceipt(data))
        .catch(() => setError("Failed to load receipt data."));
    }
  }, [receiptId]);

  if (error) {
    return <p style={{ textAlign: 'center', color: 'red' }}>{error}</p>;
  }

  if (!receipt) {
    return <p style={{ textAlign: 'center', marginTop: '2rem' }}>Loading receipt data...</p>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%" style={{ border: 'none' }}>
        <ReceiptDocument receipt={receipt} />
      </PDFViewer>
    </div>
  );
}