// app/inventory/department/types/DepartmentTypes.ts

import { z } from 'zod';

/**
 * Represents a paginated response from the API.
 * @template T - The type of items in the 'results' array.
 */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null; // URL of the next page, or null if no more pages
    previous: string | null; // URL of the previous page, or null if this is the first page
    results: T[]; // Array of items on the current page
}

/**
 * Represents a department object.
 */
export interface Department {
    id: number;
    created_by?: number | null;
    created_by_email?: string | null;
    department_name: string;
    department_created_at: string;
    department_updated_at: string;
}

/**
 * Zod schema for validating a Department object received from the API.
 */
export const departmentApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    department_name: z.string(),
    department_created_at: z.string(),
    department_updated_at: z.string(),
});

/**
 * Creates a Zod schema for validating a paginated response, given a schema for the individual items.
 * @param itemSchema - The Zod schema for an individual item in the 'results' array.
 * @returns A Zod schema for a paginated response.
 */
function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

/**
 * Zod schema for validating a paginated response containing Department objects.
 */
export const paginatedDepartmentSchema = createPaginatedResponseSchema(departmentApiSchema);