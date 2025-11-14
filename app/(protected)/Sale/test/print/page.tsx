// app/(protected)/Sale/test/print/page.tsx

"use client";

import dynamic from 'next/dynamic';
import { ReceiptDocument } from '../ReceiptDocument'; // Note the path goes up one level `../`

// --- Your Mock Data (needed again on this page) ---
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


// Dynamically import the PDFViewer to prevent SSR issues
const PDFViewer = dynamic(
  () => import('@react-pdf/renderer').then((mod) => mod.PDFViewer),
  { 
    ssr: false,
    loading: () => <p style={{ textAlign: 'center', marginTop: '2rem' }}>Loading PDF Preview...</p>
  }
);

export default function PrintPage() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%" style={{ border: 'none' }}>
        <ReceiptDocument receipt={mockRefundReceiptData} />
      </PDFViewer>
    </div>
  );
}