// app/inventory/supplier/types/SupplierTypes.ts

import { z } from 'zod';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export const supplierApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    supplier_name: z.string(),
    supplier_address: z.string(),
    supplier_telephone_number: z.string(),
    supplier_balance: z.string().optional(),
    total_purchased: z.string(),
    total_paid: z.string(),
    total_due: z.string(),
    supplier_created_at: z.string(),
    supplier_updated_at: z.string(),
    is_active: z.boolean(),
});
export type Supplier = z.infer<typeof supplierApiSchema>;

function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}
export const paginatedSupplierSchema = createPaginatedResponseSchema(supplierApiSchema);

export const supplierPaymentDetailApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    supplier: z.number(),
    purchase_order: z.number(),
    amount_paid: z.number(),
    amount_due: z.number(),
    transaction_type: z.enum(['purchased', 'exchanged', 'returned', 'payment']),
    return_amount: z.number().nullable(),
    return_reason: z.string(),
    payment_date: z.string(),
});
export type SupplierPaymentDetail = z.infer<typeof supplierPaymentDetailApiSchema>;