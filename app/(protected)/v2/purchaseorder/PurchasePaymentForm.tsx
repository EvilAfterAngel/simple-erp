"use client";

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, X, MinusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { PurchaseOrder, CreatePurchasePaymentPayload } from './types/POtype';
import { PaymentType, AvailableAccount } from '@/app/transactions/account-transfers/types/AllAccounts.types';
import { createPurchasePayment, getPurchaseOrder } from './actions/POactions';
import { getAvailableAccounts, getPaymentTypes } from '@/app/transactions/account-transfers/actions/AllAccounts';
import { formatCurrency } from '@/lib/utils/utils';

interface POSummaryProps {
    orderTotal: number;
    paidOnThisOrder: number;
    dueOnThisOrder: number;
    supplierCredit: number;
    totalPayable: number;
}

const POSummary: React.FC<POSummaryProps> = ({ orderTotal, paidOnThisOrder, dueOnThisOrder, supplierCredit, totalPayable }) => (
    <div className="border rounded-md p-4 space-y-2 bg-muted/20">
        <h3 className="text-lg font-semibold mb-3">Financial Summary</h3>
        
        <div className="text-sm space-y-1">
            <p className="font-semibold text-muted-foreground">This Purchase Order</p>
            <div className="flex justify-between"><span>Order Total:</span><span>{formatCurrency(orderTotal)}</span></div>
            <div className="flex justify-between"><span>Paid on this Order:</span><span>{formatCurrency(paidOnThisOrder)}</span></div>
            <div className={`flex justify-between font-medium ${dueOnThisOrder > 0 ? 'text-orange-600' : ''}`}><span>Due on this Order:</span><span>{formatCurrency(dueOnThisOrder)}</span></div>
        </div>

        <div className="text-sm space-y-1 border-t pt-3 mt-3">
             <p className="font-semibold text-muted-foreground">Supplier Account</p>
             <div className="flex justify-between text-green-600">
                <span>
                    <MinusCircle className="inline-block h-4 w-4 mr-1" />
                    Previous Credit:
                </span>
                <span>{formatCurrency(supplierCredit)}</span>
             </div>
        </div>

        <div className={`flex justify-between font-bold border-t pt-3 mt-3 text-lg ${totalPayable > 0 ? 'text-destructive' : 'text-primary'}`}>
            <span>Total Payable Now:</span>
            <span>{formatCurrency(totalPayable)}</span>
        </div>
    </div>
);

// FIX: Use z.number() instead of z.coerce.number() and provide proper default values
const paymentFormSchema = z.object({
    amount: z.number().min(0.01, "Amount must be at least 0.01"),
    paymentTypeId: z.string().min(1, "Payment type is required."),
    accountId: z.string().min(1, "An account is required."),
});

type PaymentFormData = z.infer<typeof paymentFormSchema>;

interface POPaymentSectionProps {
    purchaseOrder: PurchaseOrder;
    totalPayable: number;
    paymentTypes: PaymentType[];
    onPaymentSuccess: () => void;
}

const POPaymentSection: React.FC<POPaymentSectionProps> = ({ purchaseOrder, totalPayable, paymentTypes, onPaymentSuccess }) => {
    const [availableAccounts, setAvailableAccounts] = useState<AvailableAccount[]>([]);
    const [isAccountsLoading, setIsAccountsLoading] = useState(false);

    // FIX: Provide explicit type for useForm and proper default values
    const form = useForm<PaymentFormData>({
        resolver: zodResolver(paymentFormSchema),
        defaultValues: {
            amount: totalPayable > 0 ? totalPayable : 0,
            paymentTypeId: '',
            accountId: ''
        }
    });

    useEffect(() => {
        if (totalPayable > 0) {
            form.setValue('amount', totalPayable);
        } else {
            form.setValue('amount', 0);
        }
    }, [totalPayable, form]);

    const selectedPaymentTypeId = form.watch('paymentTypeId');

    const sourceType = useMemo(() => {
        const type = paymentTypes.find(pt => pt.id.toString() === selectedPaymentTypeId);
        const typeName = type?.name.toLowerCase() || '';
        if (typeName.includes('card') || typeName.includes('bank') || typeName.includes('cheque')) return 'bank';
        if (typeName.includes('mobile')) return 'mfs';
        if (typeName.includes('cash')) return 'cash';
        return null;
    }, [selectedPaymentTypeId, paymentTypes]);

    useEffect(() => {
        const fetchAccounts = async () => {
            const selectedType = paymentTypes.find(pt => pt.id.toString() === selectedPaymentTypeId);
            if (!selectedType) {
                setAvailableAccounts([]);
                return;
            }
            setIsAccountsLoading(true);
            try {
                const accounts = await getAvailableAccounts(selectedType.name, 'supplier_payment');
                setAvailableAccounts(accounts);
            } catch (error) {
                toast.error("Failed to load payment accounts.");
            } finally {
                setIsAccountsLoading(false);
            }
        };

        if (selectedPaymentTypeId) {
            fetchAccounts();
        } else {
            setAvailableAccounts([]);
        }
        form.resetField('accountId');
    }, [selectedPaymentTypeId, paymentTypes, form]);

    const handleAddPayment: SubmitHandler<PaymentFormData> = async (data) => {
        if (data.amount > totalPayable + 0.01) {
            toast.error("Payment cannot exceed the total payable amount.");
            return;
        }

        const payload: CreatePurchasePaymentPayload = {
            purchase_order: purchaseOrder.id,
            amount: data.amount,
            payment_type: parseInt(data.paymentTypeId, 10),
            bank_account: sourceType === 'bank' ? parseInt(data.accountId, 10) : null,
            mfs_account: sourceType === 'mfs' ? parseInt(data.accountId, 10) : null,
            central_cash_account: sourceType === 'cash' ? parseInt(data.accountId, 10) : null,
        };

        const toastId = toast.loading("Processing payment...");
        try {
            await createPurchasePayment(payload);
            toast.success("Payment added successfully!", { id: toastId });
            form.reset({ 
                amount: totalPayable > 0 ? totalPayable : 0, 
                paymentTypeId: '', 
                accountId: '' 
            });
            onPaymentSuccess();
        } catch (error: any) {
            toast.error("Failed to add payment", {
                id: toastId,
                description: error?.message || 'An unknown error occurred.'
            });
        }
    };

    if (totalPayable < 0.01) return <div className="text-center p-6 bg-green-50 rounded-lg text-green-700 font-medium">This supplier's account is fully settled or has a credit balance.</div>;
    if (purchaseOrder.status !== 'ordered' && purchaseOrder.status !== 'completed') return <div className="text-center p-6 bg-yellow-50 rounded-lg text-yellow-700 font-medium">Payments can only be made on orders with 'Ordered' or 'Completed' status.</div>;

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddPayment)} className="border bg-background rounded-lg p-6 space-y-4">
                <h3 className="text-xl font-semibold tracking-tight">Add Payment</h3>
                
                {/* FIX: Ensure the field value is properly handled */}
                <FormField 
                    control={form.control} 
                    name="amount" 
                    render={({ field }) => (
                        <FormItem>
                            <Label>Amount to Pay</Label>
                            <FormControl>
                                <Input 
                                    type="number" 
                                    step="0.01"
                                    placeholder={`Max: ${totalPayable.toFixed(2)}`} 
                                    {...field}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                    value={field.value}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )} 
                />
                
                <FormField 
                    control={form.control} 
                    name="paymentTypeId" 
                    render={({ field }) => (
                        <FormItem>
                            <Label>Payment Type</Label>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type..." />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {paymentTypes.map(pt => (
                                        <SelectItem key={pt.id} value={pt.id.toString()}>
                                            {pt.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} 
                />
                
                <FormField 
                    control={form.control} 
                    name="accountId" 
                    render={({ field }) => (
                        <FormItem>
                            <Label>From Account</Label>
                            <Select onValueChange={field.onChange} value={field.value} disabled={isAccountsLoading || !selectedPaymentTypeId}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder={isAccountsLoading ? "Loading..." : "Select account..."} />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {availableAccounts.map(acc => (
                                        <SelectItem key={acc.id} value={String(acc.id)}>
                                            {(acc as any).account_name || (acc as any).provider_name || (acc as any).name} - Bal: {acc.balance}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} 
                />
                
                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Confirm Payment
                </Button>
            </form>
        </Form>
    );
};

interface PurchasePaymentFormProps {
    onPaymentSuccess: () => void;
    onClose: () => void;
    isOpen: boolean;
    purchaseOrderId: number | null;
}

const PurchasePaymentForm: React.FC<PurchasePaymentFormProps> = ({ onPaymentSuccess, onClose, isOpen, purchaseOrderId }) => {
    const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null);
    const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchInitialData = useCallback(async () => {
        if (!isOpen || !purchaseOrderId) return;
        setIsLoading(true);
        try {
            const [poData, ptData] = await Promise.all([
                getPurchaseOrder(purchaseOrderId),
                getPaymentTypes()
            ]);
            setPurchaseOrder(poData);
            setPaymentTypes(ptData);
        } catch (error) {
            toast.error("Failed to load required data for payment.");
        } finally {
            setIsLoading(false);
        }
    }, [isOpen, purchaseOrderId]);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    const { orderTotal, paidOnThisOrder, dueOnThisOrder, supplierCredit, totalPayable } = useMemo(() => {
        if (!purchaseOrder) return { orderTotal: 0, paidOnThisOrder: 0, dueOnThisOrder: 0, supplierCredit: 0, totalPayable: 0 };
        
        const poTotal = (purchaseOrder.details || []).reduce((sum, item) => sum + parseFloat(item.total_price || '0'), 0);
        const poPaid = parseFloat(purchaseOrder.paid_amount || '0');
        const poDue = poTotal - poPaid;
        const supplierTotalDue = parseFloat(purchaseOrder.supplier_total_due || '0');
        const credit = Math.max(0, poDue - supplierTotalDue);

        return {
            orderTotal: poTotal,
            paidOnThisOrder: poPaid,
            dueOnThisOrder: poDue,
            supplierCredit: credit,
            totalPayable: supplierTotalDue > 0 ? supplierTotalDue : 0,
        };
    }, [purchaseOrder]);

    const handleSuccess = () => {
        fetchInitialData();
        onPaymentSuccess();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4">
            <div className="bg-card text-card-foreground rounded-lg shadow-xl w-full max-w-4xl max-h-[95vh] flex flex-col">
                <div className="flex justify-between items-center p-4 border-b">
                    <h2 className="text-2xl font-bold">Add Payment for PO #{purchaseOrder?.order_number || purchaseOrderId}</h2>
                    <Button variant="ghost" size="icon" onClick={onClose}><X className="h-6 w-6" /></Button>
                </div>
                {isLoading || !purchaseOrder ? (
                    <div className="flex-grow flex items-center justify-center p-10"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : (
                    <div className="overflow-y-auto p-4 md:p-6">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <POPaymentSection
                                    purchaseOrder={purchaseOrder}
                                    totalPayable={totalPayable}
                                    paymentTypes={paymentTypes}
                                    onPaymentSuccess={handleSuccess}
                                />
                            </div>
                            <div className="space-y-4">
                                <POSummary 
                                    orderTotal={orderTotal}
                                    paidOnThisOrder={paidOnThisOrder}
                                    dueOnThisOrder={dueOnThisOrder}
                                    supplierCredit={supplierCredit}
                                    totalPayable={totalPayable}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PurchasePaymentForm;