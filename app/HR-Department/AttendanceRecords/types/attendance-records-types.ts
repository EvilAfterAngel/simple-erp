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
    "Late","Half Day"
] as const;

export type AttendanceStatus = typeof AttendanceStatusChoices[number];

export interface IAttendance {
    id: number;
    empId: string;
    email: string;
    branch: string;
    status: AttendanceStatus;
    timestamp: string;
    lastModified: string;
    totalHours: number;
    overtimeHours: number;
    firstClockIn: string | null;
    lastClockOut: string | null;
    clockInOutTimes: { clock_in: string | null; clock_out: string | null }[]; // Still an array for UI
    breakStartEndTimes: IBreakPair[];
}

export const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    branch: z.string(),
    // Adjusting to match the JSON provided:
    clock_in: z.string().nullable(),
    clock_out: z.string().nullable(),
    // Removed clock_in_out_times if it's not actually in the API response
    break_start_end_times: z.array(breakPairSchema), // Assuming this is still an array
    status: z.enum(AttendanceStatusChoices),
    timestamp: z.string(),
    last_modified: z.string(),
    total_hours: z.number(),
    overtime_hours: z.number(),
});

export type IAttendanceFromAPI = z.infer<typeof attendanceApiSchema>;

export interface ICreateAttendanceRecordRequest {
    employee: number;
    timestamp: string;
    status?: AttendanceStatus;
    total_hours?: number;
    overtime_hours?: number;
    clock_in_out_times?: { clock_in: string | null; clock_out: string | null; }[];
    break_start_end_times?: { break_start: string; break_end: string | null; }[];
}

export type IUpdateAttendanceRecordRequest = Partial<ICreateAttendanceRecordRequest>;