import { z } from 'zod';
/**
 * Creates a Zod schema for a standard paginated API response.
 * @param itemSchema The Zod schema for an individual item in the 'results' array.
 */
export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().url().nullable(),
        previous: z.string().url().nullable(),
        results: z.array(itemSchema),
    });
}

/**
 * Represents a paginated response from the API.
 * @template T The type of items in the 'results' array.
 */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}
export const clockInOutPairSchema = z.object({
    clock_in: z.string().nullable(),
    clock_out: z.string().nullable(),
});

// Updated break pair schema
export const breakPairSchema = z.object({
    break_start: z.string(),
    break_end: z.string().nullable(), 
});

export interface IClockInOutPair extends z.infer<typeof clockInOutPairSchema> {}
export interface IBreakPair extends z.infer<typeof breakPairSchema> {}

export const AttendanceStatusChoices = [
    "Present", "Absent", "Holiday", "Unpaid Holiday", "Off Day", "Sick Leave",
    "Annual Leave", "Casual Leave", "Unpaid Leave", "Paid Holiday", "Paid Leave", "Global Holiday",
    "Early Out", "Late"
] as const;
export type AttendanceStatus = typeof AttendanceStatusChoices[number];

export interface IAttendance {
    id: number;
    empId: string;
    email: string;
    branch: string;
    status: AttendanceStatus;
    timestamp: string; // ISO string of the date
    lastModified: string; // ISO string of the last update
    totalHours: number;
    overtimeHours: number;
    clockIn: string | null; // ISO string
    clockOut: string | null; // ISO string
    breakStartEndTimes: IBreakPair[];
}

export const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    branch: z.string(),
    clock_in: z.string().datetime({ offset: true }).nullable(), // More specific validation
    clock_out: z.string().datetime({ offset: true }).nullable(),// More specific validation
    break_start_end_times: z.array(breakPairSchema),
    status: z.enum(AttendanceStatusChoices), // Uses the corrected list
    timestamp: z.string().datetime({ offset: true }),
    last_modified: z.string().datetime({ offset: true }),
    total_hours: z.number(),
    overtime_hours: z.number(),
});
export type IAttendanceFromAPI = z.infer<typeof attendanceApiSchema>;

export interface ICreateOrUpdateAttendanceRecordRequest {
    employee: number; // Required for create
    timestamp: string; // Required for create (e.g., '2025-09-15T00:00:00Z')
    clock_in?: string | null; // Optional ISO string
    clock_out?: string | null; // Optional ISO string
    break_start_end_times?: IBreakPair[];
    // Status, total_hours, etc., are calculated on the backend, so they shouldn't be sent.
}