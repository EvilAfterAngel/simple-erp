"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Toaster, toast } from 'sonner';
import { 
  ArrowLeft, 
  CreditCard, 
  User, 
  Building, 
  Phone, 
  MapPin, 
  Package, 
  Hash, 
  Printer, 
  Undo2,
  Receipt // Added for refund transactions
} from 'lucide-react';
import { getInvoiceById } from '@/app/(protected)/Sale/invoice/actions/invoiceactions';
import { Invoice } from '@/app/(protected)/Sale/invoice/types/invoiceType'; // Note: Ensure this type includes `adjusted_total_amount` and `refund_payments`
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import InvoicePaymentForm from '@/app/(protected)/Sale/invoice/InvoicePaymentForm';
import PrintInvoice from '@/app/(protected)/Sale/invoice/PrintInvoice';
import { Skeleton } from '@/components/ui/skeleton';


const getStatusColor = (status: Invoice['status']) => {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'processing':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'cancelled':
      return 'bg-gray-200 text-gray-800 border-gray-300';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

interface InvoiceUpdatePageProps {
  invoiceId: number;
}

const InvoiceUpdatePageSkeleton = () => (
  <div className="container mx-auto p-4 md:p-8 space-y-6 animate-pulse">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <Skeleton className="h-8 w-32 mb-4" />
        <Skeleton className="h-10 w-64 mb-2" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-40" />
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
    </div>

    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-32" />
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex justify-between items-center text-sm text-muted-foreground font-medium px-4">
            <Skeleton className="h-5 w-1/4" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-16" />
          </div>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex justify-between items-center border rounded-lg p-4">
              <div className="w-1/4"><Skeleton className="h-5 w-3/4" /></div>
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-12" />
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>

    <div className="flex justify-end">
      <div className="w-full max-w-sm space-y-3">
        <div className="flex justify-between">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-24" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="border-t my-2"></div>
        <div className="flex justify-between">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-7 w-32" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-7 w-32" />
        </div>
      </div>
    </div>
  </div>
);

const InvoiceUpdatePage: React.FC<InvoiceUpdatePageProps> = ({ invoiceId }) => {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  
  const dueAmount = useMemo(() => {
    if (!invoice) return 0;
    // The backend provides `adjusted_total_amount`, which is the correct net total after returns.
    // We use this for an accurate due amount calculation: adjusted_total - paid_amount.
    const adjustedTotal = parseFloat(invoice.adjusted_total_amount);
    const paid = parseFloat(invoice.paid_amount);
    return adjustedTotal - paid;
  }, [invoice]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const invoiceData = await getInvoiceById(invoiceId);
      setInvoice(invoiceData);
    } catch (error: any) {
      toast.error('Failed to load invoice.', { description: error.message });
      setInvoice(null);
    } finally {
      setIsLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (isLoading) {
    return <InvoiceUpdatePageSkeleton />;
  }
  
  if (!invoice) {
    return (
      <div className="flex flex-col justify-center items-center h-screen text-center">
        <h2 className="text-2xl font-bold mb-2">Invoice Not Found</h2>
        <p className="text-muted-foreground mb-4">
          The invoice you are looking for does not exist or could not be loaded.
        </p>
        <Button asChild>
          <Link href="/Sale/invoice">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Invoices
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="container mx-auto p-4 md:p-8 space-y-6">
        <Toaster richColors position="top-right" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <Button variant="outline" size="sm" asChild className="mb-4">
               <Link href="/Sale/invoice"><ArrowLeft className="mr-2 h-4 w-4" /> Back to List</Link>
            </Button>
            <h1 className="text-3xl font-bold tracking-tight">
              Invoice #{invoice.invoice_number}
            </h1>
            <p className="text-muted-foreground">
              Created on {formatDateTime(invoice.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
             <Badge className={`px-3 py-1 text-sm capitalize border self-start md:self-center ${getStatusColor(invoice.status)}`}>
                {invoice.status}
            </Badge>
            <Button variant="outline" onClick={() => setIsPrintPreviewOpen(true)}>
                <Printer className="mr-2 h-4 w-4" />
                Print
            </Button>
            <Button
              onClick={() => setIsPaymentModalOpen(true)}
              disabled={dueAmount <= 0}
            >
              <CreditCard className="mr-2 h-4 w-4" />
              Make a Payment
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> Customer Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-semibold text-base">{invoice.customer.customer_name}</p>
              <p className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" /> {invoice.customer.phone_number1}</p>
              <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4" /> {invoice.customer.address}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Building className="h-5 w-5" /> Branch Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <p className="font-semibold text-base">{invoice.branch.name}</p>
                <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4" /> {invoice.branch.address}</p>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Invoice Items</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">Item</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Unit Price</TableHead>
                  <TableHead className="text-right">Total Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.items
                  .filter(item => item.quantity > 0) // Filter out negative quantity items used for returns
                  .map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        {item.product.product_name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Hash className="h-4 w-4 text-muted-foreground" />
                        {item.product.product_sku}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>Purchased: {item.quantity}</span>
                        {item.returned_quantity > 0 && (
                           <span className="text-xs text-red-500">Returned: {item.returned_quantity}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{formatCurrency(parseFloat(item.unit_cost))}</TableCell>
                    <TableCell className="text-right">{formatCurrency(parseFloat(item.total_price))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {invoice.returns && invoice.returns.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Undo2 className="h-5 w-5" /> Returned Item Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Qty Returned</TableHead>
                    <TableHead>Return Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Return Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.returns.map((ret) => (
                    <TableRow key={ret.id}>
                      <TableCell className="font-medium">{ret.product_name}</TableCell>
                      <TableCell>{ret.quantity}</TableCell>
                      <TableCell>{formatCurrency(parseFloat(ret.total_returned_value))}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">{ret.status.replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell>{formatDateTime(ret.return_date)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
        

        <div className="flex justify-end">
            <div className="w-full max-w-sm space-y-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCurrency(parseFloat(invoice.original_total_amount))}</span>
                </div>
                {parseFloat(invoice.returned_amount) > 0 && (
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Value of Returned Items</span>
                        <span className="text-red-500">-{formatCurrency(parseFloat(invoice.returned_amount))}</span>
                    </div>
                )}
                 <div className="border-t my-1"></div>
                 <div className="flex justify-between font-semibold">
                    <span>Adjusted Total</span>
                    <span>{formatCurrency(parseFloat(invoice.adjusted_total_amount))}</span>
                </div>
                 <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Paid</span>
                    <span className="font-semibold text-green-600">{formatCurrency(parseFloat(invoice.paid_amount))}</span>
                </div>
                <div className="border-t my-1"></div>
                <div className="flex justify-between font-bold text-lg">
                    <span>{dueAmount < 0 ? 'Credit Balance' : 'Amount Due'}</span>
                    <span className={dueAmount > 0 ? 'text-red-600' : 'text-green-600'}>
                      {formatCurrency(Math.abs(dueAmount))}
                    </span>
                </div>
            </div>
        </div>
      </div>

      <InvoicePaymentForm
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onPaymentSuccess={() => {
          setIsPaymentModalOpen(false);
          toast.success("Payment successful! Updating invoice details...");
          fetchData();
        }}
        invoiceId={invoiceId}
      />
      
      {isPrintPreviewOpen && (
        <PrintInvoice
            params={{ invoiceId: invoiceId.toString() }}
            onClose={() => setIsPrintPreviewOpen(false)}
        />
      )}
    </>
  );
};

export default InvoiceUpdatePage;