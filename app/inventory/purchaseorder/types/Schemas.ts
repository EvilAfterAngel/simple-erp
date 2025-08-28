// app/inventory/purchaseorder/types/Schemas.ts

import { z } from 'zod';

/**
 * Schema for a single line item in a purchase order create/update payload.
 * Handles empty strings from form inputs by coercing to a number (which becomes 0).
 */
export const poDetailPayloadSchema = z.object({
  id: z.number().optional(), // Used when updating details on a draft PO
  product: z.coerce.number().min(1, 'Product selection is required.'),
  quantity: z.coerce.number().positive('Quantity must be a positive number.'),
  discount: z.coerce.number().min(0, 'Discount cannot be negative.').optional(),
  tax: z.coerce.number().min(0, 'Tax cannot be negative.').optional(),
  vat: z.coerce.number().min(0, 'VAT cannot be negative.').optional(),
});

/** Schema for validating the creation of a new Purchase Order. */
export const createPOSchema = z.object({
  supplier_id: z.coerce.number().min(1, 'Supplier selection is required.'),
  warehouse_id: z.coerce.number().min(1, 'Warehouse selection is required.'),
  estimated_delivery_date: z.string().nullable().optional(),
  details: z.array(poDetailPayloadSchema).min(1, 'You must add at least one product.'),
});

/**
 * Schema for validating updates to an existing Purchase Order.
 * Note: The backend enforces stricter rules based on the PO's current status.
 */
export const updatePOSchema = z.object({
    // Use z.enum for strict status validation
    status: z.enum(['draft', 'ordered', 'completed', 'cancelled']), 
    
    estimated_delivery_date: z.string().nullable().optional(),

    // Details should be optional, as they can't be updated for 'Ordered' POs.
    details: z.array(z.object({
        id: z.number().optional(), // For existing items
        product: z.coerce.number().min(1),
        quantity: z.coerce.number().int().positive("Quantity must be positive."),
        discount: z.coerce.number().min(0).optional().default(0),
        tax: z.coerce.number().min(0).optional().default(0),
        vat: z.coerce.number().min(0).optional().default(0),
    }))
    .min(1, "A purchase order must have at least one product.")
    .optional(), // Make the whole array optional
});

export type UpdatePOFormValues = z.infer<typeof updatePOSchema>;

/** Schema for validating the creation of a new Purchase Payment. */
export const createPurchasePaymentSchema = z.object({
    purchase_order: z.coerce.number().min(1, 'A Purchase Order must be selected.'),
    amount: z.coerce.number().positive("Amount must be a positive number."),
    payment_type: z.coerce.number().min(1, 'A payment type is required.'),
    bank_account: z.coerce.number().nullable().optional(),
    mfs_account: z.coerce.number().nullable().optional(),
    central_cash_account: z.coerce.number().nullable().optional(),
}).refine(data => {
    // Counts how many of the account fields are not null/undefined.
    const selectedAccountsCount = [
        data.bank_account,
        data.mfs_account,
        data.central_cash_account
    ].filter(acc => acc != null).length;
    // The count must be exactly 1.
    return selectedAccountsCount === 1;
}, {
    // This error message is not tied to a specific field but applies to the whole object.
    // In react-hook-form, you can assign it to a root error or a specific field if needed.
    message: "You must select exactly one payment source (Bank, MFS, or Central Cash).",
    path: ["bank_account"], // Assigns error to the first account field for UI convenience
});