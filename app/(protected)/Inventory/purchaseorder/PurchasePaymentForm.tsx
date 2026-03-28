//app\(protected)\Inventory\purchaseorder\PurchasePaymentForm.tsx
"use client";

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, X, ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { PurchaseOrder, CreatePurchasePaymentPayload } from './types/POtype';
import { PaymentTypeModel, AvailableAccount } from '@/app/(protected)/Accounts/types/account-types';
import { createPurchasePayment, getPurchaseOrder } from './actions/POactions';
import { getAvailableAccounts, getPaymentTypes } from '@/app/(protected)/Accounts/actions/account-actions';
import { formatCurrency } from '@/lib/utils/utils';
import { useAuth } from '@/context/AuthContext';

interface POSummaryProps {
    orderTotal: number;
    paidOnThisOrder: number;
    dueOnThisOrder: number;
    totalPayable: number;
}

const POSummary: React.FC<POSummaryProps> = ({ orderTotal, paidOnThisOrder, dueOnThisOrder, totalPayable }) => (
    <div className="border rounded-md p-4 space-y-2 bg-muted/20">
        <h3 className="text-lg font-semibold mb-3">Financial Summary</h3>

        <div className="text-sm space-y-1">
            <p className="font-semibold text-muted-foreground">This Purchase Order</p>
            <div className="flex justify-between">
                <span>Order Total:</span>
                <span>{formatCurrency(orderTotal)}</span>
            </div>
            <div className="flex justify-between">
                <span>Paid on this Order:</span>
                <span>{formatCurrency(paidOnThisOrder)}</span>
            </div>
            <div className={`flex justify-between font-medium ${dueOnThisOrder > 0 ? 'text-orange-600' : ''}`}>
                <span>Due on this Order:</span>
                <span>{formatCurrency(dueOnThisOrder)}</span>
            </div>
        </div>

        <div className={`flex justify-between font-bold border-t pt-3 mt-3 text-lg ${totalPayable > 0 ? 'text-destructive' : 'text-primary'}`}>
            <span>Total Payable Now:</span>
            <span>{formatCurrency(totalPayable)}</span>
        </div>
    </div>
);

const paymentFormSchema = z.object({
    amount: z.number().min(0.01, "Amount must be at least 0.01"),
    paymentTypeId: z.string().min(1, "Payment type is required."),
    accountId: z.string().min(1, "An account is required."),
});

type PaymentFormData = z.infer<typeof paymentFormSchema>;

interface POPaymentSectionProps {
    purchaseOrder: PurchaseOrder;
    dueOnThisOrder: number;
    paymentTypes: PaymentTypeModel[];
    onPaymentSuccess: () => void;
    canEdit: boolean;
}

const POPaymentSection: React.FC<POPaymentSectionProps> = ({
    purchaseOrder,
    dueOnThisOrder,
    paymentTypes,
    onPaymentSuccess,
    canEdit
}) => {
    const [availableAccounts, setAvailableAccounts] = useState<AvailableAccount[]>([]);
    const [isAccountsLoading, setIsAccountsLoading] = useState(false);

    const form = useForm<PaymentFormData>({
        resolver: zodResolver(paymentFormSchema),
        defaultValues: {
            amount: dueOnThisOrder > 0 ? dueOnThisOrder : 0,
            paymentTypeId: '',
            accountId: ''
        }
    });

    useEffect(() => {
        // Update form's amount field whenever the due amount changes
        form.setValue('amount', dueOnThisOrder > 0 ? dueOnThisOrder : 0);
    }, [dueOnThisOrder, form]);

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
        // Check edit permission
        if (!canEdit) {
            toast.error("You don't have permission to add payments.");
            return;
        }

        // Check against the actual due amount for this order
        if (data.amount > dueOnThisOrder + 0.01) {
            toast.error("Payment cannot exceed the amount due on this specific order.");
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
                amount: 0,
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

    if (dueOnThisOrder < 0.01) {
        return (
            <div className="text-center p-6 bg-green-50 rounded-lg text-green-700 font-medium">
                This Purchase Order is fully paid.
            </div>
        );
    }

    if (purchaseOrder.status !== 'ordered' && purchaseOrder.status !== 'completed') {
        return (
            <div className="text-center p-6 bg-yellow-50 rounded-lg text-yellow-700 font-medium">
                Payments can only be made on orders with 'Ordered' or 'Completed' status.
            </div>
        );
    }

    if (!canEdit) {
        return (
            <div className="text-center p-6 bg-amber-50 rounded-lg text-amber-700 font-medium">
                You don't have permission to add payments to purchase orders.
            </div>
        );
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddPayment)} className="border bg-background rounded-lg p-6 space-y-4">
                <h3 className="text-xl font-semibold tracking-tight">Add Payment</h3>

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
                                    placeholder={`Max: ${dueOnThisOrder.toFixed(2)}`}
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
                            <Select
                                onValueChange={field.onChange}
                                value={field.value}
                                disabled={isAccountsLoading || !selectedPaymentTypeId}
                            >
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

const PurchasePaymentForm: React.FC<PurchasePaymentFormProps> = ({
    onPaymentSuccess,
    onClose,
    isOpen,
    purchaseOrderId
}) => {
    const { can, loading: authLoading } = useAuth();
    const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null);
    const [paymentTypes, setPaymentTypes] = useState<PaymentTypeModel[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Permission checks
    const canView = can('view');
    const canEdit = can('edit');

    const fetchInitialData = useCallback(async () => {
        if (!isOpen || !purchaseOrderId) return;

        // Check view permission
        if (!canView) {
            toast.error("You don't have permission to view purchase orders.");
            onClose();
            return;
        }

        setIsLoading(true);
        try {
            const [poData, ptData] = await Promise.all([
                getPurchaseOrder(purchaseOrderId),
                getPaymentTypes()
            ]);

            setPurchaseOrder(poData);
            // Extract results from paginated response
            setPaymentTypes(ptData.results || []);

        } catch (error) {
            toast.error("Failed to load required data for payment.");
            console.error("Error fetching payment data:", error);
        } finally {
            setIsLoading(false);
        }
    }, [isOpen, purchaseOrderId, canView, onClose]);

    useEffect(() => {
        if (isOpen && !authLoading) {
            fetchInitialData();
        }
    }, [fetchInitialData, isOpen, authLoading]);

    // Calculate financial values
    const { orderTotal, paidOnThisOrder, dueOnThisOrder, totalPayable } = useMemo(() => {
        if (!purchaseOrder) return { orderTotal: 0, paidOnThisOrder: 0, dueOnThisOrder: 0, totalPayable: 0 };

        // Use total_order_value or total_value from the PO
        const poTotal = parseFloat(purchaseOrder.total_order_value || purchaseOrder.total_value || "0");
        const poPaid = parseFloat(purchaseOrder.paid_amount || "0");
        const poDue = poTotal - poPaid;

        return {
            orderTotal: poTotal,
            paidOnThisOrder: poPaid,
            dueOnThisOrder: poDue,
            totalPayable: poDue > 0 ? poDue : 0,
        };
    }, [purchaseOrder]);

    const handleSuccess = () => {
        fetchInitialData(); // Refresh data
        onPaymentSuccess(); // Notify parent
    };

    if (!isOpen) return null;

    // Loading state
    if (authLoading || isLoading) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4">
                <Card className="p-8">
                    <div className="flex items-center justify-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <p className="text-muted-foreground">Loading payment data...</p>
                    </div>
                </Card>
            </div>
        );
    }

    // Access denied for view
    if (!canView) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50 dark:bg-red-900/20">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600 dark:text-red-400" />
                        <h2 className="text-2xl font-bold text-red-700 dark:text-red-300">Access Denied</h2>
                        <p className="text-red-600 dark:text-red-400 text-center">
                            You do not have permission to view purchase order payment details.
                        </p>
                        <Button variant="outline" onClick={onClose}>Close</Button>
                    </div>
                </Card>
            </div>
        );
    }

    // Check if purchase order exists
    if (!purchaseOrder) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4">
                <Card className="p-8">
                    <div className="text-center">
                        <h2 className="text-xl font-bold mb-2">Purchase Order Not Found</h2>
                        <p className="text-muted-foreground mb-4">The requested purchase order could not be found.</p>
                        <Button onClick={onClose}>Close</Button>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4">
            <div className="bg-card text-card-foreground rounded-lg shadow-xl w-full max-w-4xl max-h-[95vh] flex flex-col">
                <div className="flex justify-between items-center p-4 border-b">
                    <div>
                        <h2 className="text-2xl font-bold">
                            Add Payment for PO #{purchaseOrder?.order_number || purchaseOrderId}
                        </h2>
                        {!canEdit && (
                            <p className="text-sm text-amber-600 mt-1">
                                View Only Mode - You don't have permission to add payments
                            </p>
                        )}
                    </div>
                    <Button variant="ghost" size="icon" onClick={onClose}>
                        <X className="h-6 w-6" />
                    </Button>
                </div>

                <div className="overflow-y-auto p-4 md:p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <POPaymentSection
                                purchaseOrder={purchaseOrder}
                                dueOnThisOrder={dueOnThisOrder}
                                paymentTypes={paymentTypes}
                                onPaymentSuccess={handleSuccess}
                                canEdit={canEdit}
                            />
                        </div>
                        <div className="space-y-4">
                            <POSummary
                                orderTotal={orderTotal}
                                paidOnThisOrder={paidOnThisOrder}
                                dueOnThisOrder={dueOnThisOrder}
                                totalPayable={totalPayable}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PurchasePaymentForm;