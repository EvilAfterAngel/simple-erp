// app\HR-Department\types\branchtimetableTypes.ts

import { z } from 'zod';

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


export interface PaginatedBranchAttendanceSettingResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: BranchAttendanceSetting[];
}
/**
 * Validation error response type
 */
export interface ValidationErrorResponse {
    detail?: string;
    [key: string]: string[] | string | undefined;
}

/**
 * Constants for valid days (matches Django VALID_DAYS)
 */
export const VALID_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
] as const;

export type DayOfWeek = typeof VALID_DAYS[number];

/**
 * Represents a branch attendance setting object.
 */
export interface BranchAttendanceSetting {
    id: number;
    branch: number;
    branch_name: string;
    clock_in_time: string; // Time string (e.g., "09:00:00")
    clock_out_time: string; // Time string (e.g., "17:00:00")
    is_active: boolean;
    created_at: string; // ISO datetime string
    updated_at: string; // ISO datetime string
    off_days: string | null; // Comma-separated days (e.g., "Saturday, Sunday")
}

/**
 * Zod schema for validating a BranchAttendanceSetting object received from the API.
 */
export const branchAttendanceSettingApiSchema = z.object({
    id: z.number(),
    branch: z.number(),
    branch_name: z.string(),
    clock_in_time: z.string(),
    clock_out_time: z.string(),
    is_active: z.boolean(),
    created_at: z.string(),
    updated_at: z.string(),
    off_days: z.string().nullable(),
});

/**
 * Zod schema for validating a paginated response containing BranchAttendanceSetting objects.
 */
export const paginatedBranchAttendanceSettingSchema = createPaginatedResponseSchema(branchAttendanceSettingApiSchema);

/**
 * Type for creating a new branch attendance setting (POST request)
 */
export interface CreateBranchAttendanceSettingRequest {
    branch: number;
    clock_in_time: string;
    clock_out_time: string;
    is_active?: boolean;
    off_days?: string | null;
}

/**
 * Type for updating a branch attendance setting (PUT/PATCH request)
 */
export interface UpdateBranchAttendanceSettingRequest {
    branch?: number;
    clock_in_time?: string;
    clock_out_time?: string;
    is_active?: boolean;
    off_days?: string | null;
}

