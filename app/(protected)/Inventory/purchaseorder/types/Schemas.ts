// app/Inventory/purchaseorder/types/Schemas.ts

import { z } from 'zod';

export const poDetailPayloadSchema = z.object({
  id: z.number().optional(),
  product: z.coerce.number().min(1, 'Product selection is required.'),
  quantity: z.coerce.number().positive('Quantity must be a positive number.'),
  discount: z.coerce.number().min(0, 'Discount cannot be negative.').optional(),
  tax: z.coerce.number().min(0, 'Tax cannot be negative.').optional(),
  vat: z.coerce.number().min(0, 'VAT cannot be negative.').optional(),
});

export const createPOSchema = z.object({
  supplier_id: z.coerce.number().min(1, 'Supplier selection is required.'),
  warehouse_id: z.coerce.number().min(1, 'Warehouse selection is required.'),
  status: z.enum(['draft', 'ordered']), // Status is required on creation
  estimated_delivery_date: z.string().nullable().optional(),
  details: z.array(poDetailPayloadSchema).min(1, 'You must add at least one product.'),
});

/**
 * CORRECTED: Schema for validating updates to an existing Purchase Order.
 * Now correctly typed and structured.
 */
export const updatePOSchema = z.object({
    status: z.enum(['draft', 'ordered', 'completed', 'cancelled']).optional(),
    estimated_delivery_date: z.string().nullable().optional(),
    details: z.array(poDetailPayloadSchema)
        .min(1, "A purchase order must have at least one product.")
        .optional(),
});

export type UpdatePOFormValues = z.infer<typeof updatePOSchema>;

export const createPurchasePaymentSchema = z.object({
    purchase_order: z.coerce.number().min(1, 'A Purchase Order must be selected.'),
    amount: z.coerce.number().positive("Amount must be a positive number."),
    payment_type: z.coerce.number().min(1, 'A payment type is required.'),
    bank_account: z.coerce.number().nullable().optional(),
    mfs_account: z.coerce.number().nullable().optional(),
    central_cash_account: z.coerce.number().nullable().optional(),
}).refine(data => {
    const selectedAccountsCount = [
        data.bank_account,
        data.mfs_account,
        data.central_cash_account
    ].filter(acc => acc != null).length;
    return selectedAccountsCount === 1;
}, {
    message: "You must select exactly one payment source (Bank, MFS, or Central Cash).",
    path: ["bank_account"],
});

/**
 * NEW: Schema for the direct refund payload.
 * Matches the DirectRefundSerializer on the backend.
 */
export const directRefundSchema = z.object({
    amount: z.coerce.number().positive("Refund amount must be a positive number."),
    payment_type: z.coerce.number().min(1, "A payment type is required."),
    notes: z.string().optional(),
    bank_account_id: z.coerce.number().nullable().optional(),
    mfs_account_id: z.coerce.number().nullable().optional(),
}).refine(data => {
    // Ensure exactly one destination account is provided
    const selectedAccountsCount = [
        data.bank_account_id,
        data.mfs_account_id
    ].filter(id => id != null).length;
    return selectedAccountsCount === 1;
}, {
    message: "You must select exactly one destination account (Bank or MFS).",
    path: ['bank_account_id'], // Point error to the first account field
});