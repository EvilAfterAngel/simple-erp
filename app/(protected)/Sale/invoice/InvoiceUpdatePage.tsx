// app/(protected)/Sale/invoice/InvoiceUpdatePage.tsx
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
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
  Truck,
  AlertCircle,
  ArrowRightLeft,
  Calendar
} from 'lucide-react';
import {
  getInvoiceById,
  getReturnsByInvoice,
  getExchangesByInvoice,
  getInvoicePayments,
  updateInvoiceDelivery
} from './actions/invoiceactions';
import {
  Invoice,
  Return,
  Exchange,
  InvoicePayment,
  DeliveryStatus
} from './types/invoiceType';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import InvoicePaymentForm from './InvoicePaymentForm';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/context/AuthContext';
import ReturnList from './ReturnList';
import PaymentHistory from './PaymentHistory';
import DeliveryUpdateModal from './DeliveryUpdateModal';

// ============= Helper Functions =============

const getStatusColor = (status: Invoice['status'], isActive: boolean = true) => {
  if (!isActive) {
    return 'bg-gray-200 text-gray-600 border-gray-300 line-through';
  }

  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'processing':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'cancelled':
      return 'bg-gray-200 text-gray-600 border-gray-300 line-through';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const getDeliveryStatusBadge = (status: DeliveryStatus) => {
  switch (status) {
    case 'PAID_BY_CUSTOMER':
      return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Paid by Customer</Badge>;
    case 'PAID_BY_BRANCH':
      return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Paid by Branch</Badge>;
    case 'FREE':
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Free Delivery</Badge>;
    case 'NONE':
    default:
      return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">Self Pickup</Badge>;
  }
};

const getReturnStatusBadge = (status: Return['status']) => {
  switch (status) {
    case 'pending_approval':
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending Approval</Badge>;
    case 'approved':
      return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Approved</Badge>;
    case 'rejected':
      return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Rejected</Badge>;
    case 'processed':
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Processed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

const getExchangeStatusBadge = (status: Exchange['status']) => {
  switch (status) {
    case 'pending_approval':
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending Approval</Badge>;
    case 'approved':
      return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Approved</Badge>;
    case 'rejected':
      return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Rejected</Badge>;
    case 'processed':
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Processed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

// ============= Skeleton Component =============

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

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[...Array(3)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-6 w-40" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      ))}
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
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex justify-between">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-24" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ============= Main Component =============

interface InvoiceUpdatePageProps {
  invoiceId: number;
}

const InvoiceUpdatePage: React.FC<InvoiceUpdatePageProps> = ({ invoiceId }) => {
  const { can, user } = useAuth();
  const isSuperuser = user?.is_superuser || false;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [returns, setReturns] = useState<Return[]>([]);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [payments, setPayments] = useState<InvoicePayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('items');

  // ============= Calculations =============

  const grandTotal = useMemo(() => {
    if (!invoice) return 0;
    return parseFloat(invoice.grand_total || invoice.total_amount || '0');
  }, [invoice]);

  const paidAmount = useMemo(() => {
    if (!invoice) return 0;
    return parseFloat(invoice.paid_amount || '0');
  }, [invoice]);

  const dueAmount = useMemo(() => {
    return grandTotal - paidAmount;
  }, [grandTotal, paidAmount]);

  const paymentProgress = useMemo(() => {
    if (grandTotal === 0) return 0;
    return Math.min((paidAmount / grandTotal) * 100, 100);
  }, [grandTotal, paidAmount]);

  const adjustedTotal = useMemo(() => {
    if (!invoice) return 0;
    return parseFloat(invoice.adjusted_total_amount || '0');
  }, [invoice]);

  const returnedAmount = useMemo(() => {
    if (!invoice) return 0;
    return parseFloat(invoice.returned_amount || '0');
  }, [invoice]);

  const deliveryCharge = useMemo(() => {
    if (!invoice) return 0;
    return parseFloat(invoice.delivery_charge || '0');
  }, [invoice]);

  const deliveryChargePaid = useMemo(() => {
    if (!invoice) return 0;
    return parseFloat(invoice.delivery_charge_paid || '0');
  }, [invoice]);

  const isActive = useMemo(() => {
    return invoice?.is_active !== false;
  }, [invoice]);

  // ============= Data Fetching =============

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [invoiceData, returnsData, exchangesData, paymentsData] = await Promise.all([
        getInvoiceById(invoiceId),
        getReturnsByInvoice(invoiceId),
        getExchangesByInvoice(invoiceId),
        getInvoicePayments(invoiceId)
      ]);

      setInvoice(invoiceData);
      setReturns(returnsData);
      setExchanges(exchangesData);
      setPayments(paymentsData);
    } catch (error: any) {
      toast.error('Failed to load invoice data.', { description: error.message });
      setInvoice(null);
    } finally {
      setIsLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ============= Event Handlers =============

  const handleDeliveryUpdate = async (
    invoiceId: number,  // Add this parameter
    deliveryData: {
      delivery_charge: string;
      delivery_status: DeliveryStatus
    }
  ) => {
    if (!can('change')) {
      toast.error("You don't have permission to update delivery.");
      return;
    }

    const toastId = toast.loading('Updating delivery details...');
    try {
      // Use the passed invoiceId instead of the closure variable
      const updatedInvoice = await updateInvoiceDelivery(invoiceId, deliveryData);
      setInvoice(updatedInvoice);
      toast.success('Delivery details updated successfully.', { id: toastId });
      setIsDeliveryModalOpen(false);
    } catch (error: any) {
      toast.error('Failed to update delivery.', {
        id: toastId,
        description: error.message
      });
    }
  };

  const handlePaymentSuccess = () => {
    setIsPaymentModalOpen(false);
    toast.success('Payment recorded successfully!');
    fetchData();
  };

  // ============= Loading State =============

  if (isLoading) {
    return <InvoiceUpdatePageSkeleton />;
  }

  // ============= Not Found State =============

  if (!invoice) {
    return (
      <div className="flex flex-col justify-center items-center h-screen text-center">
        <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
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

  // ============= Render =============

  return (
    <>
      <div className="container mx-auto p-4 md:p-8 space-y-6">
        <Toaster richColors position="top-right" />

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <Button variant="outline" size="sm" asChild className="mb-4">
              <Link href="/Sale/invoice">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to List
              </Link>
            </Button>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                Invoice #{invoice.invoice_number}
              </h1>
              <Badge className={`px-3 py-1 text-sm capitalize border ${getStatusColor(invoice.status, isActive)}`}>
                {invoice.status}
              </Badge>
              {!isActive && (
                <Badge variant="secondary" className="bg-gray-200">
                  Archived
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-1">
              Created on {formatDateTime(invoice.created_at)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {can('change') && isActive && invoice.status !== 'cancelled' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setIsDeliveryModalOpen(true)}
                >
                  <Truck className="mr-2 h-4 w-4" />
                  Update Delivery
                </Button>
                <Button
                  onClick={() => setIsPaymentModalOpen(true)}
                  disabled={dueAmount <= 0}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Make Payment
                </Button>
              </>
            )}
            <Button asChild variant="default">
              <Link href={`/Sale/invoice/${invoiceId}/invoice-pdf-viewer`}>
                <Printer className="mr-2 h-4 w-4" /> Print / PDF
              </Link>
            </Button>
          </div>
        </div>

        {/* Payment Progress */}
        {isActive && invoice.status !== 'cancelled' && (
          <Card className="bg-muted/50">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Payment Progress</span>
                <span className="text-sm font-medium">
                  {formatCurrency(paidAmount)} / {formatCurrency(grandTotal)}
                </span>
              </div>
              <Progress value={paymentProgress} className="h-2" />
              <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                <span>Due: {formatCurrency(dueAmount)}</span>
                <span>{paymentProgress.toFixed(0)}% Paid</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Customer, Branch, and Delivery Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Customer Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" /> Customer Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-semibold text-base">{invoice.customer.customer_name}</p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" /> {invoice.customer.phone_number1}
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" /> {invoice.customer.address}
              </p>
            </CardContent>
          </Card>

          {/* Branch Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" /> Branch Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-semibold text-base">{invoice.branch.name}</p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" /> {invoice.branch.address}
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" /> {invoice.branch.phone_number}
              </p>
            </CardContent>
          </Card>

          {/* Delivery Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5" /> Delivery Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status:</span>
                {getDeliveryStatusBadge(invoice.delivery_status)}
              </div>
              {deliveryCharge > 0 && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Charge:</span>
                    <span className="font-medium">{formatCurrency(deliveryCharge)}</span>
                  </div>
                  {deliveryChargePaid > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Paid:</span>
                      <span className="font-medium text-green-600">{formatCurrency(deliveryChargePaid)}</span>
                    </div>
                  )}
                  {deliveryCharge - deliveryChargePaid > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Due:</span>
                      <span className="font-medium text-red-500">{formatCurrency(deliveryCharge - deliveryChargePaid)}</span>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tabs for Items, Returns, Exchanges, Payments */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="items" className="flex items-center gap-2">
              <Package className="h-4 w-4" /> Items
            </TabsTrigger>
            <TabsTrigger value="returns" className="flex items-center gap-2">
              <Undo2 className="h-4 w-4" /> Returns ({returns.length})
            </TabsTrigger>
            <TabsTrigger value="exchanges" className="flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4" /> Exchanges ({exchanges.length})
            </TabsTrigger>
            <TabsTrigger value="payments" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" /> Payments ({payments.length})
            </TabsTrigger>
          </TabsList>

          {/* Items Tab */}
          <TabsContent value="items">
            <Card>
              <CardHeader>
                <CardTitle>Invoice Items</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[35%]">Item</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Discount</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoice.items
                      .filter(item => item.quantity > 0)
                      .map((item) => {
                        const unitPrice = parseFloat(item.unit_cost);
                        const discount = parseFloat(item.discount || '0');
                        const total = parseFloat(item.total_price);

                        return (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">
                              <div className="flex flex-col">
                                <span>{item.product.product_name}</span>
                                {item.notes && (
                                  <span className="text-xs text-muted-foreground">{item.notes}</span>
                                )}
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
                                <span>{item.quantity}</span>
                                {item.returnable_quantity > 0 && (
                                  <span className="text-xs text-green-600">
                                    Returnable: {item.returnable_quantity}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>{formatCurrency(unitPrice)}</TableCell>
                            <TableCell>{discount > 0 ? formatCurrency(discount) : '-'}</TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(total)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Returns Tab */}
          <TabsContent value="returns">
            <ReturnList
              returns={returns}
              onRefresh={fetchData}
              canApprove={can('change')}
            />
          </TabsContent>

          {/* Exchanges Tab */}
          <TabsContent value="exchanges">
            <Card>
              <CardHeader>
                <CardTitle>Exchange History</CardTitle>
              </CardHeader>
              <CardContent>
                {exchanges.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Returned Item</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>New Item</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Price Diff</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {exchanges.map((exchange) => {
                        const diff = parseFloat(exchange.price_difference);
                        return (
                          <TableRow key={exchange.id}>
                            <TableCell>
                              <div className="font-medium">
                                {exchange.returned_item?.product?.product_name || `Product #${exchange.returned_item}`}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                @ {formatCurrency(parseFloat(exchange.returned_item_unit_price))}
                              </div>
                            </TableCell>
                            <TableCell>{exchange.returned_quantity}</TableCell>
                            <TableCell>
                              <div className="font-medium">
                                {exchange.new_product?.product_name || `Product #${exchange.new_product}`}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                @ {formatCurrency(parseFloat(exchange.new_item_unit_price))}
                              </div>
                            </TableCell>
                            <TableCell>{exchange.new_quantity}</TableCell>
                            <TableCell>
                              <span className={diff >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {diff >= 0 ? '+' : ''}{formatCurrency(Math.abs(diff))}
                              </span>
                            </TableCell>
                            <TableCell>{getExchangeStatusBadge(exchange.status)}</TableCell>
                            <TableCell>{formatDateTime(exchange.created_at)}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No exchanges found for this invoice.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">
            <PaymentHistory
              payments={payments}
              onRefresh={fetchData}
            />
          </TabsContent>
        </Tabs>

        {/* Financial Summary */}
        <Card className="bg-muted/30">
          <CardHeader>
            <CardTitle>Financial Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal (Items)</span>
                  <span className="font-medium">{formatCurrency(grandTotal - deliveryCharge)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Delivery Charge</span>
                  <span className="font-medium">{formatCurrency(deliveryCharge)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Grand Total</span>
                  <span>{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              <div className="space-y-3">
                {returnedAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Returned Items</span>
                    <span className="text-red-500">-{formatCurrency(returnedAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Adjusted Total</span>
                  <span className="font-medium">{formatCurrency(adjustedTotal)}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Paid</span>
                  <span className="font-semibold text-green-600">{formatCurrency(paidAmount)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span>{dueAmount < 0 ? 'Credit Balance' : 'Amount Due'}</span>
                  <span className={dueAmount > 0 ? 'text-red-600' : 'text-green-600'}>
                    {formatCurrency(Math.abs(dueAmount))}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment Modal */}
      {isPaymentModalOpen && (
        <InvoicePaymentForm
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          onPaymentSuccess={handlePaymentSuccess}
          invoiceId={invoiceId}
          dueAmount={dueAmount}
        />
      )}

      {/* Delivery Update Modal */}
      {isDeliveryModalOpen && (
        <DeliveryUpdateModal
          isOpen={isDeliveryModalOpen}
          onClose={() => setIsDeliveryModalOpen(false)}
          invoice={invoice}
          onSave={handleDeliveryUpdate}
        />
      )}
    </>
  );
};

export default InvoiceUpdatePage;