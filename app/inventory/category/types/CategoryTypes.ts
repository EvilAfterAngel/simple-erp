// app/inventory/category/types/CategoryTypes.ts

import { z } from 'zod';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface Category {
    id: number;
    created_by?: number | null;
    created_by_email?: string | null;
    category_name: string;
    category_created_at: string;
    category_updated_at: string;
}

export const categoryApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    category_name: z.string(),
    category_created_at: z.string(),
    category_updated_at: z.string(),
});

function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export const paginatedCategorySchema = createPaginatedResponseSchema(categoryApiSchema);