// app/Settings/department/types/DepartmentTypes.ts

import { z } from 'zod';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface Department {
    id: number;
    created_by?: number | null;
    created_by_email?: string | null;
    department_name: string;
    department_created_at: string;
    department_updated_at: string;
}

export const departmentApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    department_name: z.string(),
    department_created_at: z.string(),
    department_updated_at: z.string(),
});

function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export const paginatedDepartmentSchema = createPaginatedResponseSchema(departmentApiSchema);