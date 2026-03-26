// app/(protected)/Settings/warehouse/types/WarehouseTypes.ts
import { z } from 'zod';

export const warehouseApiSchema = z.object({
    id: z.number(),
    branch: z.number(),
    branch_name: z.string().optional(), // From serializer
    warehouse_name: z.string(),
    warehouse_address: z.string(),
    warehouse_telephone_number: z.string().nullable(),
    is_active: z.boolean(),
    created_at: z.string(), // Matches backend
    updated_at: z.string(), // Matches backend
    deleted_at: z.string().nullable().optional(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable().optional(), // From BaseSerializer
    updated_by: z.number().nullable().optional(), // Missing in your current type
    updated_by_email: z.string().nullable().optional(), // Missing in your current type
});

export const warehousePayloadSchema = warehouseApiSchema.omit({
    id: true,
    created_at: true,
    updated_at: true,
    deleted_at: true,
    created_by: true,
    created_by_email: true,
    updated_by: true,
    updated_by_email: true,
}).extend({
    branch: z.number().min(1, "Branch is required"),
    warehouse_name: z.string().min(1, "Warehouse name is required"),
    warehouse_address: z.string().min(1, "Warehouse address is required"),
    warehouse_telephone_number: z.string().nullable().optional(),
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

// Branch type (keep as is)
export const branchSchema = z.object({
    id: z.number(),
    name: z.string(),
    code: z.string(),
    timezone: z.string(),
    address: z.string(),
    phone_number: z.string(),
    is_active: z.boolean(),
    branch_created_at: z.string().optional(),
    branch_updated_at: z.string().optional(),
});
export type Branch = z.infer<typeof branchSchema>;