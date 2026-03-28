//app\(protected)\Inventory\category\types\CategoryTypes.ts
import { z } from 'zod';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface Category {
    id: number;
    category_name: string;
    is_active: boolean;
    created_by?: number | null;
    created_by_email?: string | null;
    updated_by?: number | null;
    updated_by_email?: string | null;
    created_at: string;
    created_at_local?: string | null;
    updated_at: string;
    updated_at_local?: string | null;
    deleted_at?: string | null;
}

export const categoryApiSchema = z.object({
    id: z.number(),
    category_name: z.string(),
    is_active: z.boolean().default(true),
    created_by: z.number().nullable().optional(),
    created_by_email: z.string().nullable().optional(),
    updated_by: z.number().nullable().optional(),
    updated_by_email: z.string().nullable().optional(),
    created_at: z.string(),
    created_at_local: z.string().nullable().optional(),
    updated_at: z.string(),
    updated_at_local: z.string().nullable().optional(),
    deleted_at: z.string().nullable().optional(),
});

export const categoryPayloadSchema = z.object({
    category_name: z.string().min(1, "Category name is required"),
    is_active: z.boolean().optional().default(true)
});

export const bulkCategoryPayloadSchema = z.array(categoryPayloadSchema);

function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export const paginatedCategorySchema = createPaginatedResponseSchema(categoryApiSchema);

export type CategoryPayload = z.infer<typeof categoryPayloadSchema>;
export type CategoryListQueryParams = {
    page?: number;
    page_size?: number;
    search?: string;
    ordering?: string;
    is_active?: boolean;
};