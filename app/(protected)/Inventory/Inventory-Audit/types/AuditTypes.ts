// app\(protected)\Inventory\Inventory-Audit\types\AuditTypes.ts

import { z } from 'zod';

// Update MinimalUser to match what the API actually returns
export interface MinimalUser {
    id: number;
    emp_id: string;
    email: string;
    full_name: string;  // API returns full_name, not first_name/last_name
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface InventoryAudit {
    id: number;
    product: number;
    product_sku: string;
    product_name: string;
    created_by: MinimalUser;
    created_by_email: string | null;
    updated_by?: MinimalUser;  // Add updated_by field
    updated_by_email?: string | null;  // Add updated_by_email
    current_purchase_price: string;
    total_purchased_quantity: number;
    total_sold_quantity: number;
    total_damaged_quantity: number;
    manual_count: string;
    last_audit_date: string;
    created_at: string;
    updated_at: string;
    is_active?: boolean;  // Add if needed
}

// Update schema to match the actual API response
export const minimalUserSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    full_name: z.string(),  // Changed from first_name/last_name to full_name
});

export const inventoryAuditApiSchema = z.object({
    id: z.number(),
    product: z.number(),
    product_sku: z.string(),
    product_name: z.string(),
    created_by: minimalUserSchema,
    created_by_email: z.string().email().nullable(),
    updated_by: minimalUserSchema.optional(),  // Add updated_by as optional
    updated_by_email: z.string().email().nullable().optional(),  // Add updated_by_email as optional
    current_purchase_price: z.string(),
    total_purchased_quantity: z.number().int(),
    total_sold_quantity: z.number().int(),
    total_damaged_quantity: z.number().int(),
    manual_count: z.string(),
    last_audit_date: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
    is_active: z.boolean().optional(),  // Add is_active as optional
});

function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().url().nullable(),
        previous: z.string().url().nullable(),
        results: z.array(itemSchema),
    });
}

export const paginatedInventoryAuditSchema = createPaginatedResponseSchema(inventoryAuditApiSchema);