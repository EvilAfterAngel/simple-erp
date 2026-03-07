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

// Punch type for the new JSON-based system
export const punchSchema = z.object({
    type: z.enum(['IN', 'OUT']),
    time: z.string().datetime({ offset: true }),
});

export interface IPunch extends z.infer<typeof punchSchema> {}

// Updated break pair schema - now matches your backend structure
export const breakPairSchema = z.object({
    break_start: z.string().datetime({ offset: true }).nullable(),
    break_end: z.string().datetime({ offset: true }).nullable(),
});

export interface IBreakPair extends z.infer<typeof breakPairSchema> {}

export const AttendanceStatusChoices = [
    "Present", "Absent", "Holiday", "Unpaid Holiday", "Off Day", "Sick Leave",
    "Annual Leave", "Casual Leave", "Unpaid Leave", "Paid Holiday", "Paid Leave", "Global Holiday",
    "Early Out", "Late"
] as const;
export type AttendanceStatus = typeof AttendanceStatusChoices[number];

// Frontend interface for attendance records
export interface IAttendance {
    id: number;
    empId: string;
    email: string;
    employeeFullName: string;
    branch: string;
    status: AttendanceStatus;
    attendanceDate: string; // ISO string date (YYYY-MM-DD format)
    firstClockIn: string | null; // ISO string
    firstClockInDisplay: string | null; // Human readable time (e.g., "10:00 AM")
    lastClockOut: string | null; // ISO string
    lastClockOutDisplay: string | null; // Human readable time (e.g., "08:00 PM")
    scheduledStartTime: string | null; // Time string (e.g., "10:00")
    scheduledEndTime: string | null; // Time string (e.g., "20:00")
    totalHours: number;
    overtimeHours: number;
    breakDurationHours: number;
    totalBreakSeconds: number;
    punches: IPunch[]; // Array of IN/OUT punches
    isManuallyEdited: boolean;
    timestamp: string; // ISO string of the date with timezone
    lastModified: string; // ISO string of the last update
}

// API schema that matches your backend response exactly
export const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    employee_full_name: z.string(),
    branch: z.string(),
    status: z.enum(AttendanceStatusChoices),
    attendance_date: z.string(), // YYYY-MM-DD format
    first_clock_in: z.string().datetime({ offset: true }).nullable(),
    first_clock_in_display: z.string().nullable(),
    last_clock_out: z.string().datetime({ offset: true }).nullable(),
    last_clock_out_display: z.string().nullable(),
    scheduled_start_time: z.string().nullable(),
    scheduled_end_time: z.string().nullable(),
    total_hours: z.number(),
    overtime_hours: z.number(),
    break_duration_hours: z.number(),
    total_break_seconds: z.number(),
    punches: z.array(punchSchema),
    is_manually_edited: z.boolean(),
    timestamp: z.string().datetime({ offset: true }),
    last_modified: z.string().datetime({ offset: true }),
});

export type IAttendanceFromAPI = z.infer<typeof attendanceApiSchema>;

// For creating new attendance records
export interface ICreateAttendanceRecordRequest {
    employee: number; // Required for create
    timestamp: string; // Required for create (e.g., '2026-01-31T00:00:00+06:00')
    punches?: IPunch[]; // Optional - array of punch times
    status?: AttendanceStatus; // Optional status
}

// For updating existing attendance records
export interface IUpdateAttendanceRecordRequest {
    punches?: IPunch[]; // Update punch array
    status?: AttendanceStatus; // Update status
    is_manually_edited?: boolean; // Mark as manually edited
}

// For clock-in/out actions
export interface IClockActionRequest {
    action?: 'clock_in' | 'clock_out'; // For kiosk endpoints
}

// For kiosk punch
export interface IKioskPunchRequest {
    uid: string; // Employee UID
    action?: 'clock_in' | 'clock_out'; // Optional for action endpoints
}

// For getting current status
export interface IAttendanceStatusResponse {
    employee_details: {
        email: string;
        emp_id: string;
        branch: string;
    };
    current_server_time_dhaka: string;
    is_currently_clocked_in: boolean;
    is_on_break: boolean;
    todays_attendance: IAttendanceFromAPI | null;
    history: IAttendanceFromAPI[];
    message: string;
}

// Transformer functions
export function transformAttendanceFromAPI(apiData: IAttendanceFromAPI): IAttendance {
    return {
        id: apiData.id,
        empId: apiData.emp_id,
        email: apiData.email,
        employeeFullName: apiData.employee_full_name,
        branch: apiData.branch,
        status: apiData.status,
        attendanceDate: apiData.attendance_date,
        firstClockIn: apiData.first_clock_in,
        firstClockInDisplay: apiData.first_clock_in_display,
        lastClockOut: apiData.last_clock_out,
        lastClockOutDisplay: apiData.last_clock_out_display,
        scheduledStartTime: apiData.scheduled_start_time,
        scheduledEndTime: apiData.scheduled_end_time,
        totalHours: apiData.total_hours,
        overtimeHours: apiData.overtime_hours,
        breakDurationHours: apiData.break_duration_hours,
        totalBreakSeconds: apiData.total_break_seconds,
        punches: apiData.punches,
        isManuallyEdited: apiData.is_manually_edited,
        timestamp: apiData.timestamp,
        lastModified: apiData.last_modified,
    };
}

export function transformAttendanceToAPI(frontendData: Partial<IAttendance>): Partial<IAttendanceFromAPI> {
    return {
        punches: frontendData.punches,
        status: frontendData.status,
        is_manually_edited: frontendData.isManuallyEdited,
    };
}

// Utility functions for working with punches
export function createPunch(type: 'IN' | 'OUT', time?: Date): IPunch {
    const now = time || new Date();
    return {
        type,
        time: now.toISOString(),
    };
}

export function calculateTotalHoursFromPunches(punches: IPunch[]): number {
    let totalSeconds = 0;
    
    for (let i = 0; i < punches.length - 1; i += 2) {
        const inPunch = punches[i];
        const outPunch = punches[i + 1];
        
        if (inPunch.type === 'IN' && outPunch.type === 'OUT') {
            const inTime = new Date(inPunch.time);
            const outTime = new Date(outPunch.time);
            totalSeconds += (outTime.getTime() - inTime.getTime()) / 1000;
        }
    }
    
    return totalSeconds / 3600; // Convert seconds to hours
}

export function isCurrentlyClockedIn(punches: IPunch[]): boolean {
    if (punches.length === 0) return false;
    
    const lastPunch = punches[punches.length - 1];
    return lastPunch.type === 'IN';
}

export function getLastClockOutTime(punches: IPunch[]): string | null {
    for (let i = punches.length - 1; i >= 0; i--) {
        if (punches[i].type === 'OUT') {
            return punches[i].time;
        }
    }
    return null;
}

export function getFirstClockInTime(punches: IPunch[]): string | null {
    for (let i = 0; i < punches.length; i++) {
        if (punches[i].type === 'IN') {
            return punches[i].time;
        }
    }
    return null;
}