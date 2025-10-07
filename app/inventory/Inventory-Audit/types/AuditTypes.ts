// app/inventory/Inventory-Audit/types/AuditTypes.ts

import { z } from 'zod';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface MinimalUser {
    id: number;
    emp_id: string;
    email: string;
    full_name: string;
}

export interface InventoryAudit {
    id: number;
    product: number;
    product_sku: string;
    product_name: string;
    created_by: MinimalUser;
    created_by_email: string | null;
    current_purchase_price: string;
    total_purchased_quantity: number;
    total_sold_quantity: number;
    total_damaged_quantity: number;
    manual_count: string;
    last_audit_date: string;
    created_at: string;
    updated_at: string;
}

export const minimalUserSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    full_name: z.string(),
});

export const inventoryAuditApiSchema = z.object({
    id: z.number(),
    product: z.number(),
    product_sku: z.string(),
    product_name: z.string(),
    created_by: minimalUserSchema,
    created_by_email: z.string().email().nullable(),
    current_purchase_price: z.string(),
    total_purchased_quantity: z.number().int(),
    total_sold_quantity: z.number().int(),
    total_damaged_quantity: z.number().int(),
    manual_count: z.string(),
    last_audit_date: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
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