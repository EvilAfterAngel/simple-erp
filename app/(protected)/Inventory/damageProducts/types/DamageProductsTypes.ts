// app\(protected)\Inventory\damageProducts\types\DamageProductsTypes.ts
import { z } from 'zod';

export const damagedProductApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable().optional(),
    updated_by: z.number().nullable().optional(),
    updated_by_email: z.string().nullable().optional(),
    product: z.number(),
    product_name: z.string().optional(),
    quantity: z.number().positive().int(),
    reason: z.string(),
    date_occurred: z.string(),
    warehouse: z.number().nullable(),
    warehouse_name: z.string().nullable().optional(),
    is_active: z.boolean().default(true),
    created_at: z.string().optional(),
    created_at_local: z.string().optional(),
    updated_at: z.string().optional(),
    updated_at_local: z.string().optional(),
    deleted_at: z.string().nullable().optional(),
});

export const damagedProductPayloadSchema = z.object({
    product: z.number().min(1, "Product is required."),
    quantity: z.number().positive("Quantity must be a positive number."),
    reason: z.string().min(1, "Reason is required."),
    warehouse: z.number().nullable().optional(),
});

export type DamagedProduct = z.infer<typeof damagedProductApiSchema>;
export type DamagedProductPayload = z.infer<typeof damagedProductPayloadSchema>;

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export const paginatedDamagedProductSchema = createPaginatedResponseSchema(damagedProductApiSchema);

export const damagedProductItemSchema = z.object({
  product: z.number().min(1, "Product is required."),
  quantity: z.number().int().positive("Quantity must be a positive number."),
});

export const createMultipleDamagedProductsPayloadSchema = z.object({
  reason: z.string().min(1, "A reason is required for the batch."),
  warehouse: z.number().nullable().optional(),
  items: z.array(damagedProductItemSchema).min(1, "You must add at least one product."),
});

export type CreateMultipleDamagedProductsPayload = z.infer<typeof createMultipleDamagedProductsPayloadSchema>;

// Add soft delete/restore types
export interface SoftDeleteResponse {
    success: boolean;
    message: string;
}