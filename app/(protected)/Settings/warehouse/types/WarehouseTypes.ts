// app/(protected)/Settings/warehouse/types/WarehouseTypes.ts

import { z } from "zod";

export const warehouseApiSchema = z.object({
  id: z.number(),
  branch: z.number(),
  branch_name: z.string().optional(),
  warehouse_name: z.string(),
  warehouse_address: z.string(),
  warehouse_telephone_number: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.string(),
  created_at_local: z.string(),
  updated_at: z.string(),
  updated_at_local: z.string(),
  deleted_at: z.string().nullable().optional(),
  created_by: z.number().nullable(),
  created_by_email: z.string().nullable().optional(), // Make nullable and optional
  updated_by: z.number().nullable().optional(),
  updated_by_email: z.string().nullable().optional(), // Make nullable and optional
});

export const warehousePayloadSchema = warehouseApiSchema
  .omit({
    id: true,
    created_at: true,
    created_at_local: true,
    updated_at: true,
    updated_at_local: true,
    deleted_at: true,
    created_by: true,
    created_by_email: true,
    updated_by: true,
    updated_by_email: true,
  })
  .extend({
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
export type PaginatedWarehouseResponse = z.infer<
  typeof paginatedWarehouseSchema
>;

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
