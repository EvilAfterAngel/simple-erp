// app/(protected)/Sale/invoice-receipts/payment-receipts/[id]/payment-receipts-details-client.tsx
"use client";

import { notFound } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { ArrowLeft, FileText, User, Calendar, CreditCard } from 'lucide-react'
import Link from 'next/link'
import { getPaymentReceiptById } from "../payment-receipts/actions/paymentreceiptsactions"
import { formatCurrency, formatDateTime } from '@/lib/utils/utils'
import { useState, useEffect } from 'react';
import type { PaymentReceipt, AccountDetails } from '../payment-receipts/types/paymentreceiptstypes';
import { Skeleton } from '@/components/ui/skeleton';
import { toast, Toaster } from "sonner";
import { LogoData } from '@/app/(protected)/PrintData/types';

// Import Table components
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";


// --- HELPER FUNCTIONS (No Changes) ---
const extractName = (str: string) => str.split(' (')[0];
const extractEmail = (str: string) => {
  const match = str.match(/\(([^)]+)\)/);
  return match ? match[1] : '';
};
const extractEmployeeId = (str: string) => {
  const matches = str.match(/\(([^)]+)\)/g);
  return matches && matches.length > 1 ? matches[1].slice(1, -1) : '';
};

const formatAccountDetails = (accountDetails: AccountDetails | null | undefined) => {
  if (!accountDetails) return 'N/A';

  const { type, details } = accountDetails;

  switch (type) {
    case 'Bank Account':
      return details.bank_details?.name || details.account_name || 'N/A';
    case 'Cash Account':
      return details.account_name || 'N/A';
    case 'MFS Account':
      return details.account_name || 'N/A';
    default:
      return details.account_name || 'N/A';
  }
};
// --- END HELPER FUNCTIONS ---


const ReceiptDetailPageSkeleton = () => (
    <div className="container mx-auto py-8 animate-pulse">
        <div className="mb-4 flex justify-between items-center">
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-32" />
        </div>
        <div className="rounded-md border">
            <Table>
                <TableCaption><Skeleton className="h-6 w-1/2" /></TableCaption>
                <TableHeader>
                    <TableRow>
                        <TableHead><Skeleton className="h-4 w-24" /></TableHead>
                        <TableHead><Skeleton className="h-4 w-24" /></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-40" /></TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-40" /></TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-40" /></TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-40" /></TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-40" /></TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-40" /></TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-40" /></TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><Skeleton className="h-6 w-48" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-40" /></TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
        <div className="mt-8 pt-6 border-t">
            <Skeleton className="h-4 w-16 mb-2" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-2/3 mt-2" />
        </div>
    </div>
);


interface ReceiptDetailClientProps {
    id: string; // Receive ID as a string prop
    initialLogoData: LogoData | null; // Receive initial data from the SC
}

export default function ReceiptDetailClient({ id, initialLogoData }: ReceiptDetailClientProps) {
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [logoData, setLogoData] = useState<LogoData | null>(initialLogoData);

  useEffect(() => {
    const fetchReceipt = async () => {
      setIsLoading(true);
      try {
        const fetchedReceipt = await getPaymentReceiptById(Number(id));
        setReceipt(fetchedReceipt);
      } catch (error) {
        console.error('Error fetching receipt:', error);
        toast.error("Failed to load payment receipt details.");
        setReceipt(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReceipt();
  }, [id]);

  if (isLoading) {
    return <ReceiptDetailPageSkeleton />;
  }

  if (!receipt) {
    notFound();
    return null;
  }

  const getCustomerDisplay = (customer: string | any) => {
    if (typeof customer === 'string') {
      return {
        name: extractName(customer),
        balance: customer.match(/\(Balance: ([^)]+)\)/)?.[1] || ''
      };
    } else {
      return {
        name: customer.name || 'N/A',
        balance: customer.balance ? `Balance: ${formatCurrency(customer.balance)}` : ''
      };
    }
  };

  const getIssuedByDisplay = (issuedBy: string | any | null) => {
    if (!issuedBy) return { name: 'N/A', email: '', employeeId: '' };

    if (typeof issuedBy === 'string') {
      return {
        name: extractName(issuedBy),
        email: extractEmail(issuedBy),
        employeeId: extractEmployeeId(issuedBy)
      };
    } else {
      return {
        name: issuedBy.name || issuedBy.username || 'N/A',
        email: issuedBy.email || '',
        employeeId: issuedBy.employee_id || ''
      };
    }
  };

  const customerDisplay = getCustomerDisplay(receipt.customer);
  const issuedByDisplay = getIssuedByDisplay(receipt.issued_by);
  const pdfViewPath = `/Sale/invoice-receipts/${id}/pdf-viewer`;

  return (
    <div className="container mx-auto py-8">
      <Toaster />
      <div className="mb-4 flex justify-between items-center no-print">
        <Button asChild variant="outline">
          <Link href="/Sale/invoice-receipts/payment-receipts">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Invoice Receipts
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
          <TableCaption>Details for Payment Receipt #{receipt.receipt_number}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[150px]">Receipt Details</TableHead>
              <TableHead>Information</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">Receipt Number</TableCell>
              <TableCell>{receipt.receipt_number}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Invoice Number</TableCell>
              <TableCell>{receipt.invoice_number}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Issue Date</TableCell>
              <TableCell>{formatDateTime(receipt.issued_at)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Amount Paid</TableCell>
              <TableCell className="text-lg font-bold text-primary">{formatCurrency(receipt.amount)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Payment Method</TableCell>
              <TableCell className="flex items-center gap-1"><CreditCard className="h-4 w-4" />{receipt.payment_type_name}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Customer</TableCell>
              <TableCell>
                <div className="flex flex-col">
                  <span className="flex items-center gap-1"><User className="h-4 w-4" />{customerDisplay.name}</span>
                  {customerDisplay.balance && (
                    <span className="text-sm text-muted-foreground">
                      Outstanding: {customerDisplay.balance}
                    </span>
                  )}
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Branch</TableCell>
              <TableCell>{typeof receipt.branch === 'string' ? receipt.branch : receipt.branch?.name || 'N/A'}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Deposited To</TableCell>
              <TableCell>{formatAccountDetails(receipt.account_details)}</TableCell>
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

        {receipt.notes && (
          <div className="mt-8 pt-6 border-t">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Notes</h3>
            <p className="text-base whitespace-pre-wrap">{receipt.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}