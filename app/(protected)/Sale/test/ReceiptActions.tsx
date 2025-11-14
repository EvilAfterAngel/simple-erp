// app/(protected)/Sale/test/ReceiptActions.tsx

"use client";

import { PDFDownloadLink } from '@react-pdf/renderer';
import { ReceiptDocument } from './ReceiptDocument';
import { Button } from '@/components/ui/button';
import { Printer, Download } from 'lucide-react';
import Link from 'next/link';

interface ReceiptActionsProps {
  receipt: any;
}

export const ReceiptActions = ({ receipt }: ReceiptActionsProps) => {
  return (
    <div className="flex gap-2">
      {/* Print button is now a Link that opens the /print page in a new tab */}
      <Button asChild variant="outline">
        <Link href="/Sale/test/print" target="_blank">
          <Printer className="mr-2 h-4 w-4" />
          Print
        </Link>
      </Button>

      {/* Download button generates the PDF and triggers a download */}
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