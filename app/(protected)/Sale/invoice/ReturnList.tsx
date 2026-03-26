// app/(protected)/Sale/invoice/ReturnList.tsx
"use client";

import React, { useState, useEffect } from 'react';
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
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Return, RefundMethod, ReturnStatus } from '@/app/(protected)/Sale/invoice/types/invoiceType';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import { toast } from 'sonner';
import {
    approveReturn,
    rejectReturn,
    processRefund,
    getPaymentTypes,
    getBankAccounts,
    getMFSAccounts,
    getCashAccounts
} from '@/app/(protected)/Sale/invoice/actions/invoiceactions';
import { CheckCircle, XCircle, DollarSign, Eye, Loader2 } from 'lucide-react';

interface ReturnListProps {
    returns: Return[];
    onRefresh: () => void;
    canApprove?: boolean;
    branchId?: number; // Add branch ID for filtering cash accounts
}

// Status badge mapping
const getReturnStatusBadge = (status: ReturnStatus) => {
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

// Refund method display mapping
const REFUND_METHOD_DISPLAY: Record<RefundMethod, string> = {
    original: 'Original Payment Method',
    cash: 'Cash Refund',
    adjust_due: 'Adjust Against Due'
};

const ReturnList: React.FC<ReturnListProps> = ({
    returns,
    onRefresh,
    canApprove = false,
    branchId
}) => {
    const [selectedReturn, setSelectedReturn] = useState<Return | null>(null);
    const [actionType, setActionType] = useState<'approve' | 'reject' | 'refund' | 'view'>('view');
    const [reason, setReason] = useState('');
    const [notes, setNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Refund form state
    const [refundMethod, setRefundMethod] = useState<RefundMethod>('original');
    const [paymentTypes, setPaymentTypes] = useState<any[]>([]);
    const [bankAccounts, setBankAccounts] = useState<any[]>([]);
    const [mfsAccounts, setMFSAccounts] = useState<any[]>([]);
    const [cashAccounts, setCashAccounts] = useState<any[]>([]);
    const [selectedPaymentTypeId, setSelectedPaymentTypeId] = useState<string>('');
    const [selectedBankAccountId, setSelectedBankAccountId] = useState<string>('');
    const [selectedMFSAccountId, setSelectedMFSAccountId] = useState<string>('');
    const [selectedCashAccountId, setSelectedCashAccountId] = useState<string>('');
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);

    // Load accounts when refund dialog opens
    useEffect(() => {
        if (actionType === 'refund' && selectedReturn) {
            loadAccounts();
        }
    }, [actionType, selectedReturn]);

    const loadAccounts = async () => {
        setIsLoadingAccounts(true);
        try {
            const [pTypes, bAccounts, mAccounts, cAccounts] = await Promise.all([
                getPaymentTypes(),
                getBankAccounts(),
                getMFSAccounts(),
                getCashAccounts(branchId)
            ]);

            setPaymentTypes(pTypes);
            setBankAccounts(bAccounts);
            setMFSAccounts(mAccounts);
            setCashAccounts(cAccounts);

            // Auto-select cash payment type if available
            const cashPaymentType = pTypes.find((pt: any) =>
                pt.name.toLowerCase().includes('cash')
            );
            if (cashPaymentType) {
                setSelectedPaymentTypeId(cashPaymentType.id.toString());
            }

            // Auto-select first cash account if available
            if (cAccounts.length > 0) {
                setSelectedCashAccountId(cAccounts[0].id.toString());
            }
        } catch (error) {
            toast.error('Failed to load payment accounts');
        } finally {
            setIsLoadingAccounts(false);
        }
    };

    const handleApprove = async () => {
        if (!selectedReturn) return;
        setIsSubmitting(true);
        try {
            await approveReturn(selectedReturn.id, notes);
            toast.success('Return approved successfully');
            onRefresh();
            setSelectedReturn(null);
        } catch (error: any) {
            toast.error('Failed to approve return', { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReject = async () => {
        if (!selectedReturn || !reason) return;
        setIsSubmitting(true);
        try {
            await rejectReturn(selectedReturn.id, reason, notes);
            toast.success('Return rejected');
            onRefresh();
            setSelectedReturn(null);
        } catch (error: any) {
            toast.error('Failed to reject return', { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleProcessRefund = async () => {
        if (!selectedReturn) return;

        // Validate based on refund method
        if (refundMethod === 'adjust_due') {
            // No payment details needed
        } else if (refundMethod === 'original') {
            if (!selectedPaymentTypeId) {
                toast.error('Please select a payment type');
                return;
            }
        } else if (refundMethod === 'cash') {
            if (!selectedPaymentTypeId || !selectedCashAccountId) {
                toast.error('Please select payment type and cash account');
                return;
            }
        }

        setIsSubmitting(true);
        try {
            // Prepare payload based on selected accounts
            const payload: any = {
                notes: notes
            };

            // Add payment details based on refund method
            if (refundMethod !== 'adjust_due') {
                payload.payment_type = parseInt(selectedPaymentTypeId);

                if (selectedBankAccountId) {
                    payload.bank_account = parseInt(selectedBankAccountId);
                }
                if (selectedMFSAccountId) {
                    payload.mfs_account = parseInt(selectedMFSAccountId);
                }
                if (selectedCashAccountId) {
                    payload.cash_account = parseInt(selectedCashAccountId);
                }
            }

            await processRefund(selectedReturn.id, payload);
            toast.success('Refund processed successfully');
            onRefresh();
            setSelectedReturn(null);

            // Reset form
            setRefundMethod('original');
            setSelectedPaymentTypeId('');
            setSelectedBankAccountId('');
            setSelectedMFSAccountId('');
            setSelectedCashAccountId('');
        } catch (error: any) {
            toast.error('Failed to process refund', { description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const openModal = (ret: Return, action: 'approve' | 'reject' | 'refund' | 'view') => {
        setSelectedReturn(ret);
        setActionType(action);
        setReason('');
        setNotes('');

        // Set default refund method from return if available
        if (action === 'refund' && ret.refund_method) {
            setRefundMethod(ret.refund_method);
        } else {
            setRefundMethod('original');
        }
    };

    const selectedPaymentType = paymentTypes.find(
        (pt) => pt.id.toString() === selectedPaymentTypeId
    );

    if (returns.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Returns</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8 text-muted-foreground">
                        No returns found for this invoice.
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Return History</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead>Quantity</TableHead>
                                <TableHead>Return Value</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Return Date</TableHead>
                                <TableHead>Refund Method</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {returns.map((ret) => (
                                <TableRow key={ret.id}>
                                    <TableCell className="font-medium">{ret.product_name}</TableCell>
                                    <TableCell>{ret.quantity}</TableCell>
                                    <TableCell>{formatCurrency(parseFloat(ret.total_returned_value))}</TableCell>
                                    <TableCell>{getReturnStatusBadge(ret.status)}</TableCell>
                                    <TableCell>{formatDateTime(ret.return_date)}</TableCell>
                                    <TableCell className="capitalize">
                                        {REFUND_METHOD_DISPLAY[ret.refund_method] || ret.refund_method?.replace('_', ' ') || 'N/A'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => openModal(ret, 'view')}
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            {canApprove && ret.status === 'pending_approval' && (
                                                <>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-green-600"
                                                        onClick={() => openModal(ret, 'approve')}
                                                    >
                                                        <CheckCircle className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-red-600"
                                                        onClick={() => openModal(ret, 'reject')}
                                                    >
                                                        <XCircle className="h-4 w-4" />
                                                    </Button>
                                                </>
                                            )}
                                            {canApprove && ret.status === 'approved' && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-blue-600"
                                                    onClick={() => openModal(ret, 'refund')}
                                                >
                                                    <DollarSign className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Action Modal */}
            <Dialog open={!!selectedReturn} onOpenChange={() => setSelectedReturn(null)}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle>
                            {actionType === 'approve' && 'Approve Return'}
                            {actionType === 'reject' && 'Reject Return'}
                            {actionType === 'refund' && 'Process Refund'}
                            {actionType === 'view' && 'Return Details'}
                        </DialogTitle>
                        <DialogDescription>
                            {actionType === 'approve' && 'Are you sure you want to approve this return?'}
                            {actionType === 'reject' && 'Please provide a reason for rejection'}
                            {actionType === 'refund' && 'Process refund for this return'}
                            {actionType === 'view' && selectedReturn?.return_reason}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedReturn && (
                        <div className="space-y-4 py-4">
                            {/* View Details */}
                            {actionType === 'view' && (
                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <p className="text-sm font-medium text-muted-foreground">Product</p>
                                            <p className="font-medium">{selectedReturn.product_name}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-muted-foreground">Quantity</p>
                                            <p className="font-medium">{selectedReturn.quantity}</p>
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground">Return Value</p>
                                        <p className="font-medium text-lg">{formatCurrency(parseFloat(selectedReturn.total_returned_value))}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground">Reason</p>
                                        <p className="text-sm bg-muted p-2 rounded">{selectedReturn.return_reason}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground">Refund Method</p>
                                        <p className="text-sm">{REFUND_METHOD_DISPLAY[selectedReturn.refund_method]}</p>
                                    </div>
                                    {selectedReturn.notes && (
                                        <div>
                                            <p className="text-sm font-medium text-muted-foreground">Notes</p>
                                            <p className="text-sm bg-muted p-2 rounded">{selectedReturn.notes}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Reject Form */}
                            {actionType === 'reject' && (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="rejectionReason">Rejection Reason *</Label>
                                        <Textarea
                                            id="rejectionReason"
                                            value={reason}
                                            onChange={(e) => setReason(e.target.value)}
                                            placeholder="Why is this return being rejected?"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="rejectionNotes">Additional Notes</Label>
                                        <Textarea
                                            id="rejectionNotes"
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                            placeholder="Any additional notes..."
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Approve Form */}
                            {actionType === 'approve' && (
                                <div className="space-y-2">
                                    <Label htmlFor="approveNotes">Notes (Optional)</Label>
                                    <Textarea
                                        id="approveNotes"
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Add any notes..."
                                    />
                                </div>
                            )}

                            {/* Refund Form */}
                            {actionType === 'refund' && (
                                <div className="space-y-4">
                                    {isLoadingAccounts ? (
                                        <div className="flex justify-center items-center py-4">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                            <span className="ml-2">Loading accounts...</span>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Refund Method Selection */}
                                            <div className="space-y-2">
                                                <Label>Refund Method</Label>
                                                <Select
                                                    value={refundMethod}
                                                    onValueChange={(value: RefundMethod) => setRefundMethod(value)}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select refund method" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="original">Original Payment Method</SelectItem>
                                                        <SelectItem value="cash">Cash Refund</SelectItem>
                                                        <SelectItem value="adjust_due">Adjust Against Due</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            {/* Payment Details for non-adjust_due methods */}
                                            {refundMethod !== 'adjust_due' && (
                                                <>
                                                    {/* Payment Type */}
                                                    <div className="space-y-2">
                                                        <Label>Payment Type</Label>
                                                        <Select
                                                            value={selectedPaymentTypeId}
                                                            onValueChange={setSelectedPaymentTypeId}
                                                        >
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Select payment type" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {paymentTypes.map((pt) => (
                                                                    <SelectItem key={pt.id} value={pt.id.toString()}>
                                                                        {pt.name}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>

                                                    {/* Bank Accounts */}
                                                    {selectedPaymentType?.name.toLowerCase().includes('bank') && (
                                                        <div className="space-y-2">
                                                            <Label>Bank Account</Label>
                                                            <Select
                                                                value={selectedBankAccountId}
                                                                onValueChange={setSelectedBankAccountId}
                                                            >
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select bank account" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {bankAccounts.map((acc) => (
                                                                        <SelectItem key={acc.id} value={acc.id.toString()}>
                                                                            {acc.account_name} - {acc.account_number}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                    )}

                                                    {/* MFS Accounts */}
                                                    {selectedPaymentType?.name.toLowerCase().includes('mobile') && (
                                                        <div className="space-y-2">
                                                            <Label>MFS Account</Label>
                                                            <Select
                                                                value={selectedMFSAccountId}
                                                                onValueChange={setSelectedMFSAccountId}
                                                            >
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select MFS account" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {mfsAccounts.map((acc) => (
                                                                        <SelectItem key={acc.id} value={acc.id.toString()}>
                                                                            {acc.provider_name} - {acc.account_number}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                    )}

                                                    {/* Cash Accounts */}
                                                    {selectedPaymentType?.name.toLowerCase().includes('cash') && (
                                                        <div className="space-y-2">
                                                            <Label>Cash Account</Label>
                                                            <Select
                                                                value={selectedCashAccountId}
                                                                onValueChange={setSelectedCashAccountId}
                                                            >
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select cash account" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {cashAccounts.map((acc) => (
                                                                        <SelectItem key={acc.id} value={acc.id.toString()}>
                                                                            {acc.branch_details?.name || 'Cash Account'}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                    )}
                                                </>
                                            )}

                                            {/* Notes */}
                                            <div className="space-y-2">
                                                <Label>Notes (Optional)</Label>
                                                <Textarea
                                                    value={notes}
                                                    onChange={(e) => setNotes(e.target.value)}
                                                    placeholder="Add any notes about this refund..."
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setSelectedReturn(null)}>
                            Cancel
                        </Button>

                        {actionType === 'approve' && (
                            <Button onClick={handleApprove} disabled={isSubmitting} className="bg-green-600">
                                {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Approving...</> : 'Approve'}
                            </Button>
                        )}

                        {actionType === 'reject' && (
                            <Button onClick={handleReject} disabled={isSubmitting || !reason} variant="destructive">
                                {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Rejecting...</> : 'Reject'}
                            </Button>
                        )}

                        {actionType === 'refund' && (
                            <Button onClick={handleProcessRefund} disabled={isSubmitting || isLoadingAccounts} className="bg-blue-600">
                                {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</> : 'Process Refund'}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default ReturnList;