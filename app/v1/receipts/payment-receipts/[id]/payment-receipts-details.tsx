"use client";

import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Printer } from 'lucide-react'
import Link from 'next/link'
import { getPaymentReceiptById } from "../actions/paymentreceiptsactions"
import { formatCurrency, formatDateTime } from '@/lib/utils/utils'
import { useState, useEffect } from 'react';
import PrintPaymentReceipt from './PrintPayment-receipts';
import type { PaymentReceipt, AccountDetails } from '../types/paymentreceiptstypes'; // Import the types

// Remove the local PaymentReceipt and AccountDetails interfaces since we're importing them

// Extract components from complex strings
const extractName = (str: string) => str.split(' (')[0];
const extractEmail = (str: string) => {
  const match = str.match(/\(([^)]+)\)/);
  return match ? match[1] : '';
};
const extractEmployeeId = (str: string) => {
  const matches = str.match(/\(([^)]+)\)/g);
  return matches && matches.length > 1 ? matches[1].slice(1, -1) : '';
};

// Format account details for display (without account number)
const formatAccountDetails = (accountDetails: AccountDetails) => {
  if (!accountDetails) return 'N/A';
  
  const { type, details } = accountDetails;
  
  switch (type) {
    case 'Bank Account':
      return details.bank_details?.name || details.account_name;
    case 'Cash Account':
      return details.account_name;
    case 'MFS Account':
      return details.account_name;
    default:
      return details.account_name;
  }
};

interface ReceiptDetailPageProps {
    params: {id: string};
}

export default function ReceiptDetailPage({ params }: ReceiptDetailPageProps) {
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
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
    return <div>Loading...</div>;
  }

  // Handle string or MinimalCustomer type for customer field
  const getCustomerDisplay = (customer: string | any) => {
    if (typeof customer === 'string') {
      return {
        name: extractName(customer),
        balance: customer.match(/\(Balance: ([^)]+)\)/)?.[1] || ''
      };
    } else {
      // Handle MinimalCustomer object
      return {
        name: customer.name || 'N/A',
        balance: customer.balance ? `Balance: ${customer.balance}` : ''
      };
    }
  };

  // Handle string or MinimalUser type for issued_by field
  const getIssuedByDisplay = (issuedBy: string | any | null) => {
    if (!issuedBy) return { name: 'N/A', email: '', employeeId: '' };
    
    if (typeof issuedBy === 'string') {
      return {
        name: extractName(issuedBy),
        email: extractEmail(issuedBy),
        employeeId: extractEmployeeId(issuedBy)
      };
    } else {
      // Handle MinimalUser object
      return {
        name: issuedBy.name || issuedBy.username || 'N/A',
        email: issuedBy.email || '',
        employeeId: issuedBy.employee_id || ''
      };
    }
  };

  const handlePrintClick = () => {
    setShowPrintPreview(true);
  };

  const handleClosePrintPreview = () => {
    setShowPrintPreview(false);
  };

  const customerDisplay = getCustomerDisplay(receipt.customer);
  const issuedByDisplay = getIssuedByDisplay(receipt.issued_by);

  return (
    <div className="container mx-auto py-8">
      <div className="mb-4 flex justify-between items-center">
        <Button asChild variant="outline">
          <Link href="/v1/receipts">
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
                <p className="text-lg">{customerDisplay.name}</p>
                {customerDisplay.balance && (
                  <p className="text-sm text-muted-foreground">
                    {customerDisplay.balance}
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Branch</h3>
                <p className="text-lg">
                  {typeof receipt.branch === 'string' ? receipt.branch : receipt.branch?.name || 'N/A'}
                </p>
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
                <h3 className="text-sm font-medium text-muted-foreground">Account Details</h3>
                <p className="text-lg">{formatAccountDetails(receipt.account_details)}</p>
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

      {showPrintPreview && (
        <PrintPaymentReceipt
          params={{ receiptId: params.id }}
          onClose={handleClosePrintPreview}
        />
      )}
    </div>
  );
}