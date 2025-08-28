// app/inventory/Inventory-Audit/types/AuditTypes.ts

import { z } from 'zod';

/**
 * Represents a paginated response from the API.
 * @template T - The type of items in the 'results' array.
 */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

/**
 * Represents a minimal user object, nested within other API responses.
 */
export interface MinimalUser {
    id: number;
    emp_id: string;
    email: string;
    full_name: string;
}

/**
 * Represents a single Inventory Audit object as defined by the API.
 * Note: Decimal and DateTime fields are represented as strings in JSON.
 */
export interface InventoryAudit {
    id: number;
    product: number;
    product_sku: string;
    product_name: string;
    created_by: MinimalUser;
    created_by_email: string | null;
    current_purchase_price: string; // DecimalField -> string
    total_purchased_quantity: number;
    total_sold_quantity: number;
    total_damaged_quantity: number;
    manual_count: string; // DecimalField -> string
    last_audit_date: string; // DateTimeField -> string
    created_at: string; // DateTimeField -> string
    updated_at: string; // DateTimeField -> string
}

/**
 * Zod schema for validating a MinimalUser object.
 */
export const minimalUserSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    full_name: z.string(),
});

/**
 * Zod schema for validating an InventoryAudit object received from the API.
 * This schema matches the JSON structure sent by the backend.
 */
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
    // Correctly validates ISO 8601 date strings from the API.
    last_audit_date: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
});

/**
 * Creates a Zod schema for validating a paginated API response.
 * @param itemSchema The Zod schema for an individual item in the 'results' array.
 */
function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().url().nullable(),
        previous: z.string().url().nullable(),
        results: z.array(itemSchema),
    });
}

// Export the fully-formed schema for a paginated list of inventory audits.
export const paginatedInventoryAuditSchema = createPaginatedResponseSchema(inventoryAuditApiSchema);