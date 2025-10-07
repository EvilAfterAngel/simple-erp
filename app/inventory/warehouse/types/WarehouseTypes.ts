//app\inventory\warehouse\types\WarehouseTypes.ts
import { z } from 'zod';

export const warehouseApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    warehouse_name: z.string(),
    warehouse_address: z.string(),
    warehouse_telephone_number: z.string().nullable(),
    warehouse_created_at: z.string(),
    warehouse_updated_at: z.string(),
    is_active: z.boolean(),
});

export const warehousePayloadSchema = warehouseApiSchema.omit({
    id: true,
    created_by: true,
    created_by_email: true,
    warehouse_created_at: true,
    warehouse_updated_at: true,
}).extend({
    warehouse_name: z.string().min(1, "Warehouse name is required"),
    warehouse_address: z.string().min(1, "Warehouse address is required"),
    is_active: z.boolean().default(true),
});

export const paginatedWarehouseSchema = z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(warehouseApiSchema),
});

export type Warehouse = z.infer<typeof warehouseApiSchema>;
export type WarehousePayload = z.infer<typeof warehousePayloadSchema>;

export type PaginatedWarehouseResponse = z.infer<typeof paginatedWarehouseSchema>;

export const branchSchema = z.object({
    id: z.number(),
    name: z.string(),
    created_at: z.string().datetime().optional(),
    updated_at: z.string().datetime().optional(),
    is_active: z.boolean(),
});
export type Branch = z.infer<typeof branchSchema>;