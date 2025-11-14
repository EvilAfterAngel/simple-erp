// frontend/erp/app/(protected)/Sale/invoice-receipts/payment-receipts/ReceiptActions.tsx

"use client";

import { PDFDownloadLink } from '@react-pdf/renderer';
import { ReceiptDocument } from './ReceiptDocument';
import { Button } from '@/components/ui/button';
import { Printer, Download } from 'lucide-react';
import Link from 'next/link';
import { PaymentReceipt } from './types/paymentreceiptstypes';

interface ReceiptActionsProps {
  receipt: PaymentReceipt;
}

export const ReceiptActions = ({ receipt }: ReceiptActionsProps) => {
  return (
    <div className="flex gap-2">
      {/* The print button opens the dedicated print page in a new tab */}
      <Button asChild variant="outline">
        <Link href={`/Sale/invoice-receipts/payment-receipts/print?id=${receipt.id}`} target="_blank">
          <Printer className="mr-2 h-4 w-4" />
          Print
        </Link>
      </Button>

      {/* The download button generates the PDF directly */}
      <PDFDownloadLink
        document={<ReceiptDocument receipt={receipt} />}
        fileName={`Receipt-${receipt.receipt_number}.pdf`}
      >
        {({ loading }) => (
          <Button disabled={loading}>
            <Download className="mr-2 h-4 w-4" />
            {loading ? 'Generating...' : 'Download'}
          </Button>
        )}
      </PDFDownloadLink>
    </div>
  );
};

export default ReceiptActions;
