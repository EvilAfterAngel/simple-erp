// app/(protected)/Sale/invoice/DeliveryUpdateModal.tsx
"use client";

import React, { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { formatCurrency } from '@/lib/utils/utils';
import { DeliveryStatus, Invoice } from './types/invoiceType';

interface DeliveryUpdateModalProps {
    isOpen: boolean;
    onClose: () => void;
    invoice: Invoice;
    // UPDATED: Now accepts invoiceId as first parameter, data as second
    onSave: (invoiceId: number, data: { delivery_charge: string; delivery_status: DeliveryStatus }) => void;
    // Optional loading state if parent wants to control it
    isSaving?: boolean;
}

const DeliveryUpdateModal: React.FC<DeliveryUpdateModalProps> = ({
    isOpen,
    onClose,
    invoice,
    onSave,
    isSaving: externalIsSaving, // Allow parent to control loading state
}) => {
    const [deliveryCharge, setDeliveryCharge] = useState(invoice.delivery_charge || '0');
    const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatus>(
        invoice.delivery_status || 'NONE'
    );
    const [internalIsSaving, setInternalIsSaving] = useState(false);

    // Use external isSaving if provided, otherwise use internal state
    const isSubmitting = externalIsSaving !== undefined ? externalIsSaving : internalIsSaving;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Use internal state if parent isn't controlling it
        if (externalIsSaving === undefined) {
            setInternalIsSaving(true);
        }

        try {
            // UPDATED: Pass invoice.id as first parameter
            await onSave(invoice.id, {
                delivery_charge: deliveryCharge,
                delivery_status: deliveryStatus,
            });
            // Modal will close via parent's onClose after successful save
        } catch (error) {
            console.error('Failed to save delivery details:', error);
        } finally {
            if (externalIsSaving === undefined) {
                setInternalIsSaving(false);
            }
        }
    };

    const handleClose = () => {
        // Reset to original values when closed without saving
        setDeliveryCharge(invoice.delivery_charge || '0');
        setDeliveryStatus(invoice.delivery_status || 'NONE');
        onClose();
    };

    const deliveryStatusOptions: { value: DeliveryStatus; label: string }[] = [
        { value: 'NONE', label: 'Self Pickup / No Delivery' },
        { value: 'PAID_BY_CUSTOMER', label: 'Paid by Customer' },
        { value: 'PAID_BY_BRANCH', label: 'Paid by Branch' },
        { value: 'FREE', label: 'Free Delivery' },
    ];

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Update Delivery Details</DialogTitle>
                        <DialogDescription>
                            Update delivery charge and status for invoice #{invoice.invoice_number}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="delivery_charge">Delivery Charge</Label>
                            <Input
                                id="delivery_charge"
                                type="number"
                                step="0.01"
                                min="0"
                                value={deliveryCharge}
                                onChange={(e) => setDeliveryCharge(e.target.value)}
                                placeholder="0.00"
                                disabled={isSubmitting}
                            />
                            {parseFloat(invoice.delivery_charge_paid || '0') > 0 && (
                                <p className="text-xs text-muted-foreground">
                                    Already paid: {formatCurrency(parseFloat(invoice.delivery_charge_paid))}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="delivery_status">Delivery Status</Label>
                            <Select
                                value={deliveryStatus}
                                onValueChange={(value) => setDeliveryStatus(value as DeliveryStatus)}
                                disabled={isSubmitting}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select delivery status" />
                                </SelectTrigger>
                                <SelectContent>
                                    {deliveryStatusOptions.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default DeliveryUpdateModal;