// app/(protected)/Sale/refund-receipts/refund-receipts/[id]/page.tsx

import { notFound } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, User, FileText } from 'lucide-react';
import Link from 'next/link';
import { getRefundReceiptById } from "../actions/refundreceiptsactions";
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils/utils';

// Import Table components
import {
  Table,
  TableBody,
  TableCell,
  TableCaption,
  TableRow,
  TableHeader,
  TableHead,
} from "@/components/ui/table";

// --- HELPER FUNCTIONS ---
const extractName = (str: string) => {
  if (!str) return 'N/A';
  // Get everything before the first comma
  return str.split(',')[0]?.trim() || 'N/A';
};

const extractEmail = (str: string) => {
  if (!str) return '';
  const parts = str.split(',');
  // Return the second part if it exists and looks like an email
  const potentialEmail = parts[1]?.trim() || '';
  return potentialEmail.includes('@') ? potentialEmail : '';
};

const extractEmployeeId = (str: string) => {
  if (!str) return '';
  const parts = str.split(',');
  // Return the third part if it exists
  return parts[2]?.trim() || '';
};
// --- END HELPER FUNCTIONS ---

interface ReceiptDetailPageProps {
  params: { id: string };
}

export default async function RefundReceiptDetailPage({ params }: ReceiptDetailPageProps) {
  const id = Number(params.id);
  
  // Fetch receipt data on the server
  let receipt;
  try {
    receipt = await getRefundReceiptById(id);
  } catch (error) {
    console.error('Error fetching refund receipt:', error);
    notFound();
  }

  if (!receipt) {
    notFound();
  }

  const getCustomerDisplay = (customer: string) => {
    return {
      name: extractName(customer),
      balance: customer.match(/\(Balance: ([^)]+)\)/)?.[1] || ''
    };
  };

const getIssuedByDisplay = (issuedBy: string | null | undefined) => {
  if (!issuedBy) return { name: 'N/A', email: '', employeeId: '' };
  
  const parts = issuedBy.split(',').map(part => part.trim());
  
  return {
    name: parts[0] || 'N/A',
    email: parts[1] || '',
    employeeId: parts[2] || ''
  };
};

  const customerDisplay = getCustomerDisplay(receipt.customer);
  const issuedByDisplay = getIssuedByDisplay(receipt.issued_by);

  // Correct PDF viewer path
  const pdfViewPath = `/Sale/refund-receipts/refund-receipts/${receipt.id}/refund-pdf-viewer`;

  return (
    <div className="container mx-auto py-8">
      <div className="mb-4 flex justify-between items-center no-print">
        <Button asChild variant="outline">
          <Link href="/Sale/refund-receipts">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Refund Receipts
          </Link>
        </Button>
        <div className="flex gap-2">
            <Button
              asChild
              variant="default"
            >
              <Link href={pdfViewPath}>
                <FileText className="mr-2 h-4 w-4" /> Print / Save
              </Link>
            </Button>
        </div>
      </div>

      <div className="rounded-md border bg-card p-6 shadow-sm">
        <Table>
          <TableCaption>Details for Refund Receipt #{receipt.receipt_number}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[150px]">Field</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">Receipt Number</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-6 w-6 text-orange-500" />
                  {receipt.receipt_number}
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Issued At</TableCell>
              <TableCell>{formatDate(receipt.issued_at)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Invoice Number</TableCell>
              <TableCell>{receipt.invoice_number}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Customer</TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    {customerDisplay.name}
                  </span>
                  {customerDisplay.balance && (
                    <span className="text-sm text-muted-foreground ml-5">
                      Balance: {customerDisplay.balance}
                    </span>
                  )}
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Branch</TableCell>
              <TableCell>{receipt.branch}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Refund Amount</TableCell>
              <TableCell className="text-2xl font-bold text-red-600">
                -{formatCurrency(receipt.amount)}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Refund Method</TableCell>
              <TableCell className="capitalize">{receipt.refund_method?.replace('_', ' ') || 'N/A'}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Original Payment Type</TableCell>
              <TableCell>{receipt.payment_type_name}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Issued By</TableCell>
              <TableCell>
                <div className="space-y-1">
                  <p className="font-medium">{issuedByDisplay.name}</p>
                  {issuedByDisplay.email && (
                    <p className="text-sm text-muted-foreground">{issuedByDisplay.email}</p>
                  )}
                  {issuedByDisplay.employeeId && (
                    <p className="text-sm text-muted-foreground">ID: {issuedByDisplay.employeeId}</p>
                  )}
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      {receipt.notes && (
        <div className="mt-8 pt-6 border-t">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">Notes</h3>
          <p className="text-base whitespace-pre-wrap">{receipt.notes}</p>
        </div>
      )}
    </div>
  );
}