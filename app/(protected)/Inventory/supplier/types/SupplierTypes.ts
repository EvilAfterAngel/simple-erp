import { z } from 'zod';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// Branch type (assuming you have this)
export const branchSchema = z.object({
    id: z.number(),
    name: z.string(),
    code: z.string().optional(),
});
export type Branch = z.infer<typeof branchSchema>;

// Main Supplier Schema - Updated to match backend exactly
export const supplierApiSchema = z.object({
    id: z.number(),
    
    // Tenant Isolation
    branch: z.number().nullable().optional(),
    branch_details: branchSchema.nullable().optional(),
    
    // Core Fields
    supplier_name: z.string(),
    supplier_address: z.string(),
    supplier_telephone_number: z.string(),
    
    // Financial Fields
    supplier_balance: z.string().default('0.00'),
    total_purchased: z.string().default('0.00'),
    total_paid: z.string().default('0.00'),
    total_due: z.string().default('0.00'),
    
    // Audit & Soft Delete
    is_active: z.boolean().default(true),
    created_at: z.string(), // Changed from supplier_created_at
    updated_at: z.string(), // Changed from supplier_updated_at
    deleted_at: z.string().nullable().optional(),
    
    // User Relations
    created_by: z.number().nullable(),
    created_by_email: z.string().email().nullable(),
    updated_by: z.number().nullable(),
    updated_by_email: z.string().email().nullable(),
});
export type Supplier = z.infer<typeof supplierApiSchema>;

// Helper for paginated responses
function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export const paginatedSupplierSchema = createPaginatedResponseSchema(supplierApiSchema);

// Purchase Order History Schema
export const purchaseOrderHistoryItemSchema = z.object({
    id: z.number(),
    order_number: z.string(),
    status: z.string(),
    order_date: z.string(),
    details: z.array(z.object({
        subtotal: z.string(),
    }).passthrough()),
});
export type PurchaseOrderHistoryItem = z.infer<typeof purchaseOrderHistoryItemSchema>;
export const paginatedPurchaseOrderHistorySchema = createPaginatedResponseSchema(purchaseOrderHistoryItemSchema);

// Supplier Payment Detail Schema - Updated to match backend exactly
export const supplierPaymentDetailApiSchema = z.object({
    id: z.number(),
    
    // Relations
    supplier: z.number(),
    purchase_order: z.object({
        id: z.number(),
        order_number: z.string(),
        status: z.string(),
    }),
    
    // Financial Fields
    amount_paid: z.string(),
    amount_due: z.string(),
    transaction_type: z.enum(['purchased', 'exchanged', 'returned', 'payment', 'refund', 'cancelled']),
    transaction_type_display: z.string(),
    
    // Return Details
    return_amount: z.string().nullable(),
    return_reason: z.string(),
    
    // Audit Fields - Standardized
    created_at: z.string(), // Changed from payment_date
    updated_at: z.string(),
    
    // User Relations
    created_by: z.number().nullable(),
    created_by_email: z.string().email().nullable(),
    updated_by: z.number().nullable(),
    updated_by_email: z.string().email().nullable(),
});
export type SupplierPaymentDetail = z.infer<typeof supplierPaymentDetailApiSchema>;
export const paginatedSupplierPaymentDetailSchema = createPaginatedResponseSchema(supplierPaymentDetailApiSchema);

// Payload Schemas for Create/Update
export const supplierPayloadSchema = z.object({
    branch: z.number().nullable().optional(),
    supplier_name: z.string().min(1, "Supplier name is required"),
    supplier_address: z.string().min(1, "Address is required"),
    supplier_telephone_number: z.string().min(10, "A valid telephone number is required").optional().or(z.literal('')),
    is_active: z.boolean().optional(),
});
export type SupplierPayload = z.infer<typeof supplierPayloadSchema>;

// Query Parameters
export type SupplierListQueryParams = {
    page?: number;
    page_size?: number;
    search?: string;
    ordering?: 'supplier_name' | '-supplier_name' | 'created_at' | '-created_at';
    branch?: number;
    is_active?: boolean | string; // Allow both boolean and string
};