// app/attendance/EmployeeSchedule/types/EmployeeScheduleTypes.ts
import { z } from 'zod';

// =================================================================================
// GENERIC HELPERS
// =================================================================================

function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().url().nullable(),
        previous: z.string().url().nullable(),
        results: z.array(itemSchema),
    });
}

// =================================================================================
// EMPLOYEE TYPES
// Corresponds to the /attendance/employees endpoint
// =================================================================================

/**
 * Represents a single employee object as received from the EmployeeViewSet.
 */
export interface Employee {
    id: number;
    email: string;
    full_name: string;
    branch_name: string;
}

/**
 * Zod schema for validating an Employee object from the API.
 * This is the schema your `getEmployeeById` action was looking for.
 */
// FIX: Renamed from 'employeeApiSchema' to 'employeeSchema' for consistency
// with the actions.ts file.
export const employeeSchema = z.object({
    id: z.number(),
    email: z.string().email(),
    full_name: z.string(),
    branch_name: z.string(),
});

/**
 * Zod schema for validating a paginated response containing Employee objects.
 */
// FIX: Updated this to use the renamed 'employeeSchema'
export const paginatedEmployeeSchema = createPaginatedResponseSchema(employeeSchema);

/**
 * Represents a paginated response for employees.
 */
export type PaginatedEmployeeResponse = z.infer<typeof paginatedEmployeeSchema>;


// =================================================================================
// EMPLOYEE SCHEDULE TYPES
// Corresponds to the employee-schedules endpoints
// =================================================================================

export const DAY_OF_WEEK_CHOICES = [
    { value: 0, label: "Monday" },
    { value: 1, label: "Tuesday" },
    { value: 2, label: "Wednesday" },
    { value: 3, label: "Thursday" },
    { value: 4, label: "Friday" },
    { value: 5, label: "Saturday" },
    { value: 6, label: "Sunday" },
] as const;

export type DayOfWeek = typeof DAY_OF_WEEK_CHOICES[number]['value'];
export type DayOfWeekLabel = typeof DAY_OF_WEEK_CHOICES[number]['label'];

export const employeeScheduleApiSchema = z.object({
    id: z.number(),
    employee: z.number(),
    employee_full_name: z.string(),
    day_of_week: z.number().refine(val => val >= 0 && val <= 6, {
        message: "Invalid day of the week received from API. Must be between 0 and 6.",
    }).transform(val => val as DayOfWeek),
    start_time: z.string().regex(/^\d{2}:\d{2}:\d{2}$/, "Invalid time format. Use HH:MM:SS."),
    end_time: z.string().regex(/^\d{2}:\d{2}:\d{2}$/, "Invalid time format. Use HH:MM:SS."),
    effective_start_date: z.string().nullable(),
    effective_end_date: z.string().nullable(),
    // Updated to handle various datetime formats
    created_at: z.string(),
    updated_at: z.string(),
});

export type EmployeeSchedule = z.infer<typeof employeeScheduleApiSchema>;

export const paginatedEmployeeScheduleSchema = createPaginatedResponseSchema(employeeScheduleApiSchema);

export type PaginatedEmployeeScheduleResponse = z.infer<typeof paginatedEmployeeScheduleSchema>;

export const createEmployeeScheduleRequestSchema = z.object({
    employee: z.number({ required_error: "Employee is required." }),
    day_of_week: z.union([
        z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)
    ], {
        required_error: "Day of the week is required.",
    }),
    start_time: z.string({ required_error: "Start time is required." }).regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format. Use HH:MM or HH:MM:SS."),
    end_time: z.string({ required_error: "End time is required." }).regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format. Use HH:MM or HH:MM:SS."),
    effective_start_date: z.string().nullable().optional(),
    effective_end_date: z.string().nullable().optional(),
}).superRefine((data, ctx) => {
    if (data.start_time >= data.end_time) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "End time must be after start time.",
            path: ["end_time"],
        });
    }
    if (data.effective_start_date && data.effective_end_date && data.effective_start_date > data.effective_end_date) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Effective end date must be on or after the effective start date.",
            path: ["effective_end_date"],
        });
    }
});

export type CreateEmployeeScheduleRequest = z.infer<typeof createEmployeeScheduleRequestSchema>;

export const updateEmployeeScheduleRequestSchema = createEmployeeScheduleRequestSchema
    .partial()
    .superRefine((data, ctx) => {
        if (data.start_time && data.end_time && data.start_time >= data.end_time) {
            ctx.addIssue({ code: "custom", message: "End time must be after start time.", path: ["end_time"] });
        }
        if (data.effective_start_date && data.effective_end_date && data.effective_start_date > data.effective_end_date) {
            ctx.addIssue({ code: "custom", message: "End date must be on or after start date.", path: ["effective_end_date"] });
        }
    });

export type UpdateEmployeeScheduleRequest = z.infer<typeof updateEmployeeScheduleRequestSchema>;

// =================================================================================
// GENERAL API TYPES
// =================================================================================

export interface EmployeeScheduleListFilter {
    employee?: number;
    day_of_week?: DayOfWeek;
}

export interface ValidationErrorResponse {
    detail?: string;
    [key: string]: string[] | string | undefined;
}