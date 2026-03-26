// app/(protected)/Sale/invoice/PaymentHistory.tsx
"use client";

import React, { useMemo } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { InvoicePayment } from '@/app/(protected)/Sale/invoice/types/invoiceType';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import {
    CreditCard,
    Landmark,
    Smartphone,
    Wallet,
    Truck,
    Receipt,
    RefreshCw
} from 'lucide-react';

interface PaymentHistoryProps {
    payments: InvoicePayment[];
    onRefresh?: () => void;
}

const getPaymentIcon = (paymentTypeName: string) => {
    switch (paymentTypeName?.toLowerCase()) {
        case 'cash':
            return <Wallet className="h-4 w-4" />;
        case 'card':
        case 'credit card':
            return <CreditCard className="h-4 w-4" />;
        case 'bank':
        case 'bank transfer':
        case 'bank transfer':
            return <Landmark className="h-4 w-4" />;
        case 'mobile':
        case 'mfs':
        case 'mobile payment':
            return <Smartphone className="h-4 w-4" />;
        case 'delivery':
        case 'delivery charge':
            return <Truck className="h-4 w-4" />;
        default:
            return <Receipt className="h-4 w-4" />;
    }
};

const getPaymentTypeBadge = (paymentTypeName: string) => {
    const lowerName = paymentTypeName?.toLowerCase() || '';

    if (lowerName.includes('cash')) {
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Cash</Badge>;
    } else if (lowerName.includes('card')) {
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Card</Badge>;
    } else if (lowerName.includes('bank')) {
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Bank Transfer</Badge>;
    } else if (lowerName.includes('mobile') || lowerName.includes('mfs')) {
        return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">Mobile Payment</Badge>;
    } else if (lowerName.includes('cheque')) {
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Cheque</Badge>;
    } else if (lowerName.includes('delivery')) {
        return <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200">Delivery</Badge>;
    }

    return <Badge variant="outline">{paymentTypeName || 'N/A'}</Badge>;
};

const PaymentHistory: React.FC<PaymentHistoryProps> = ({ payments }) => {
    // Calculate payment splits (items vs delivery)
    const paymentSummary = useMemo(() => {
        const totalPayments = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);

        // Check if any payment is for delivery (you might need to add a field to identify this)
        // For now, we'll just show total
        return {
            total: totalPayments,
            itemPayments: totalPayments, // This could be refined if your API distinguishes
            deliveryPayments: 0 // This could be calculated if your API provides delivery charge paid
        };
    }, [payments]);

    if (payments.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <RefreshCw className="h-5 w-5" />
                        Payment History
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8 text-muted-foreground">
                        <Receipt className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p>No payments recorded for this invoice.</p>
                        <p className="text-sm mt-1">Payments will appear here once recorded.</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center justify-between">
                    <span>Payment History</span>
                    <Badge variant="secondary" className="text-sm">
                        {payments.length} {payments.length === 1 ? 'payment' : 'payments'}
                    </Badge>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/50">
                                <TableHead className="w-[180px]">Date & Time</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Payment Method</TableHead>
                                <TableHead className="hidden md:table-cell">Account Details</TableHead>
                                <TableHead className="text-right">Reference</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payments.map((payment) => {
                                const amount = parseFloat(payment.amount);
                                return (
                                    <TableRow key={payment.id} className="hover:bg-muted/50">
                                        <TableCell className="font-medium">
                                            <div className="flex flex-col">
                                                <span>{formatDateTime(payment.payment_date)}</span>
                                                <span className="text-xs text-muted-foreground">
                                                    ID: {payment.id}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-green-600">
                                                    {formatCurrency(amount)}
                                                </span>
                                                {/* You could add delivery charge indicator here if available */}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                {getPaymentIcon(payment.payment_type?.name)}
                                                <div className="flex flex-col">
                                                    {getPaymentTypeBadge(payment.payment_type?.name)}
                                                    <span className="text-xs text-muted-foreground mt-1">
                                                        {payment.payment_type?.name || 'N/A'}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            {payment.bank_account && (
                                                <div className="text-sm space-y-1">
                                                    <div className="font-medium">{payment.bank_account.account_name}</div>
                                                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <Landmark className="h-3 w-3" />
                                                        {payment.bank_account.bank_details?.name || 'Bank'} •
                                                        ...{payment.bank_account.account_number.slice(-4)}
                                                    </div>
                                                </div>
                                            )}
                                            {payment.mfs_account && (
                                                <div className="text-sm space-y-1">
                                                    <div className="font-medium">{payment.mfs_account.provider_name}</div>
                                                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <Smartphone className="h-3 w-3" />
                                                        {payment.mfs_account.account_number}
                                                    </div>
                                                </div>
                                            )}
                                            {payment.cash_account && (
                                                <div className="text-sm space-y-1">
                                                    <div className="font-medium">Cash Drawer</div>
                                                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <Wallet className="h-3 w-3" />
                                                        {payment.cash_account.branch_details?.name || 'Branch'} •
                                                        Bal: {formatCurrency(parseFloat(payment.cash_account.balance || '0'))}
                                                    </div>
                                                </div>
                                            )}
                                            {!payment.bank_account && !payment.mfs_account && !payment.cash_account && (
                                                <span className="text-sm text-muted-foreground">No account details</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant="outline" className="font-mono text-xs">
                                                PAY-{payment.id}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>

                {/* Payment Summary Section */}
                <div className="mt-6 space-y-3">
                    <Separator />

                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Total Items Payment</span>
                        <span className="font-medium">{formatCurrency(paymentSummary.itemPayments)}</span>
                    </div>

                    {/* Add delivery payment line if you can distinguish it */}
                    {paymentSummary.deliveryPayments > 0 && (
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Total Delivery Payment</span>
                            <span className="font-medium">{formatCurrency(paymentSummary.deliveryPayments)}</span>
                        </div>
                    )}

                    <Separator />

                    <div className="flex justify-between items-center">
                        <span className="font-semibold">Total Payments Received</span>
                        <span className="font-bold text-lg text-green-600">
                            {formatCurrency(paymentSummary.total)}
                        </span>
                    </div>
                </div>

                {/* Optional: Add a note about delivery charge if partially paid */}
                {payments.some(p => p.payment_type?.name?.toLowerCase().includes('delivery')) && (
                    <div className="mt-4 p-3 bg-blue-50 text-blue-700 rounded-md text-sm flex items-center gap-2">
                        <Truck className="h-4 w-4" />
                        <span>Some payments include delivery charges.</span>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default PaymentHistory;