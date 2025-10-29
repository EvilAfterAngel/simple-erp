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
import { ArrowLeft, CreditCard, User, Building, Phone, MapPin, Package, Hash, Printer } from 'lucide-react';
import { getInvoiceById, getInvoiceItemsByInvoice } from '@/app/(protected)/v1/invoice/actions/invoiceactions';
import { Invoice, InvoiceItem } from '@/app/(protected)/v1/invoice/types/invoiceType';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import InvoicePaymentForm from '@/app/(protected)/v1/invoice/InvoicePaymentForm';
import PrintInvoice from '@/app/(protected)/v1/invoice/PrintInvoice';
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
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  
  const dueAmount = useMemo(() => (invoice ? parseFloat(invoice.due_amount) : 0), [invoice]);

  const fetchData = useCallback(async () => {
    // No need to set loading to true here if we want the skeleton to persist until data arrives
    try {
      const [invoiceData, itemsData] = await Promise.all([
        getInvoiceById(invoiceId),
        getInvoiceItemsByInvoice(invoiceId),
      ]);
      setInvoice(invoiceData);
      setItems(itemsData);
    } catch (error: any) {
      toast.error('Failed to load invoice.', { description: error.message });
      // Set invoice to null explicitly on error to show the "Not Found" page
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
          <Link href="/v1/invoice">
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
               <Link href="/v1/invoice"><ArrowLeft className="mr-2 h-4 w-4" /> Back to List</Link>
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
                {items.map((item) => (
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
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{formatCurrency(parseFloat(item.unit_cost))}</TableCell>
                    <TableCell className="text-right">{formatCurrency(parseFloat(item.total_price))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <div className="flex justify-end">
            <div className="w-full max-w-sm space-y-2">
                <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>--</span>
                </div>
                 <div className="flex justify-between text-muted-foreground">
                    <span>Total Paid</span>
                    <span className="text-green-600">{formatCurrency(parseFloat(invoice.paid_amount))}</span>
                </div>
                <div className="border-t my-2"></div>
                <div className="flex justify-between font-bold text-lg">
                    <span>Total Amount</span>
                    <span>{formatCurrency(parseFloat(invoice.total_amount))}</span>
                </div>
                 <div className="flex justify-between font-bold text-lg">
                    <span>Amount Due</span>
                    <span className={dueAmount > 0 ? 'text-red-600' : 'text-primary'}>{formatCurrency(dueAmount)}</span>
                </div>
            </div>
        </div>
      </div>

      {/* --- PAYMENT MODAL --- */}
      <InvoicePaymentForm
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onPaymentSuccess={() => {
          setIsPaymentModalOpen(false);
          toast.success("Payment successful! Updating invoice details...");
          // Refetch data without showing the skeleton again
          fetchData();
        }}
        invoiceId={invoiceId}
      />
      
      {/* --- Conditionally render the print preview modal --- */}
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