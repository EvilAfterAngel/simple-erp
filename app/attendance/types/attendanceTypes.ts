// app/attendance/types/attendanceTypes.ts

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

/**
 * Represents a paginated response from the API.
 * @template T - The type of items in the 'results' array.
 */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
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

// Optional utility types for better type safety with off_days
export type OffDays = DayOfWeek[];

/**
 * Converts off_days string to array of DayOfWeek
 */
export const parseOffDays = (offDays: string | null): OffDays => {
    if (!offDays || offDays.trim() === '') return [];
    return offDays.split(',').map(day => day.trim() as DayOfWeek);
};

/**
 * Converts array of DayOfWeek to off_days string
 */
export const formatOffDays = (days: OffDays): string => {
    return days.join(', ');
};

// ==================== ATTENDANCE TYPES ====================

export const AttendanceStatusChoices = [
    'Present',
    'Absent',
    'Holiday',
    'Unpaid Holiday',
    'Off Day',
    'Sick Leave',
    'Annual Leave',
    'Casual Leave',
    'Unpaid Leave',
    'Paid Holiday',
    'Paid Leave',
    'Global Holiday',
] as const;

export type AttendanceStatus = typeof AttendanceStatusChoices[number];

export interface ClockInOutPair {
    clock_in: string | null; // ISO datetime string
    clock_out: string | null; // ISO datetime string
}

export interface BreakPair {
    break_start: string; // ISO datetime string
    break_end: string; // ISO datetime string
}

export interface Attendance {
    id: number;
    emp_id: string;
    email: string;
    branch: string;
    // employee: number; // REMOVE THIS
    clock_in_out_times: ClockInOutPair[];
    break_start_end_times: BreakPair[];
    status: AttendanceStatus;
    timestamp: string;
    last_modified: string;
    overtime_hours: number;
    total_hours: number;
    // is_manually_clocked: boolean; // REMOVE THIS
}

export const clockInOutPairSchema = z.object({
    clock_in: z.string().nullable(),
    clock_out: z.string().nullable(),
});

export const breakPairSchema = z.object({
    break_start: z.string(),
    break_end: z.string(),
});

export const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    employee: z.number(),
    email: z.string(),
    branch: z.string(),
    clock_in_out_times: z.array(clockInOutPairSchema),
    break_start_end_times: z.array(breakPairSchema),
    status: z.enum(AttendanceStatusChoices),
    timestamp: z.string(),
    last_modified: z.string(),
    overtime_hours: z.number(),
    total_hours: z.number(),
    is_manually_clocked: z.boolean(),
});

export const paginatedAttendanceSchema = createPaginatedResponseSchema(attendanceApiSchema);

// ==================== PAID LEAVE TYPES ====================

export interface PaidLeave {
    id: number;
    employee: number; // User ID
    year: number;
    max_sick_leave: number;
    max_annual_leave: number;
    max_casual_leave: number;
    max_holiday_pay: number;
    max_public_holiday_pay: number;
    carry_over: number;
}

export const paidLeaveApiSchema = z.object({
    id: z.number(),
    employee: z.number(),
    year: z.number(),
    max_sick_leave: z.number(),
    max_annual_leave: z.number(),
    max_casual_leave: z.number(),
    max_holiday_pay: z.number(),
    max_public_holiday_pay: z.number(),
    carry_over: z.number(),
});

export const paginatedPaidLeaveSchema = createPaginatedResponseSchema(paidLeaveApiSchema);

// ==================== LEAVE TYPES ====================

export const LeaveTypeChoices = [
    'Sick Leave',
    'Annual Leave',
    'Casual Leave',
    'Unpaid Leave',
] as const;

export const LeaveStatusChoices = [
    'Pending',
    'Approved',
    'Rejected',
] as const;

export type LeaveType = typeof LeaveTypeChoices[number];
export type LeaveStatus = typeof LeaveStatusChoices[number];

export interface Leave {
    id: number;
    employee: number; // User ID
    leave_type: LeaveType;
    start_date: string; // ISO date string
    end_date: string; // ISO date string
    status: LeaveStatus;
    reason: string;
    created_at: string; // ISO datetime string
    updated_at: string; // ISO datetime string
    approved_by: number | null; // User ID
    approval_date: string | null; // ISO datetime string
    year: number;
    start_time: string | null; // Time string (HH:MM:SS)
    end_time: string | null; // Time string (HH:MM:SS)
    is_paid: boolean;
}

export const leaveApiSchema = z.object({
    id: z.number(),
    employee: z.number(),
    leave_type: z.enum(LeaveTypeChoices),
    start_date: z.string(),
    end_date: z.string(),
    status: z.enum(LeaveStatusChoices),
    reason: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
    approved_by: z.number().nullable(),
    approval_date: z.string().nullable(),
    year: z.number(),
    start_time: z.string().nullable(),
    end_time: z.string().nullable(),
    is_paid: z.boolean(),
});

export const paginatedLeaveSchema = createPaginatedResponseSchema(leaveApiSchema);

// ==================== HOLIDAY TYPES ====================

export interface Holiday {
    id: number;
    user: number; // User ID
    name: string;
    start_date: string; // ISO date string
    end_date: string; // ISO date string
    description: string | null;
    approved_by: number | null; // User ID
    duration: number;
    is_paid: boolean;
    status: LeaveStatus;
}

export const holidayApiSchema = z.object({
    id: z.number(),
    user: z.number(),
    name: z.string(),
    start_date: z.string(),
    end_date: z.string(),
    description: z.string().nullable(),
    approved_by: z.number().nullable(),
    duration: z.number(),
    is_paid: z.boolean(),
    status: z.enum(LeaveStatusChoices),
});

export const paginatedHolidaySchema = createPaginatedResponseSchema(holidayApiSchema);

// ==================== GLOBAL HOLIDAY TYPES ====================

export interface GlobalHoliday {
    id: number;
    name: string;
    start_date: string; // ISO date string
    end_date: string; // ISO date string
    description: string | null;
    is_paid: boolean;
    duration: number;
}

export const globalHolidayApiSchema = z.object({
    id: z.number(),
    name: z.string(),
    start_date: z.string(),
    end_date: z.string(),
    description: z.string().nullable(),
    is_paid: z.boolean(),
    duration: z.number(),
});

export const paginatedGlobalHolidaySchema = createPaginatedResponseSchema(globalHolidayApiSchema);

// ==================== ATTENDANCE REPORT TYPES ====================

export const ReportTypeChoices = [
    'daily',
    'weekly',
    'monthly',
] as const;

export type ReportType = typeof ReportTypeChoices[number];

export interface StatusDistribution {
    [status: string]: number;
}

export interface AttendanceReport {
    id: number;
    employee: number; // User ID
    report_type: ReportType;
    start_date: string; // ISO date string
    end_date: string; // ISO date string
    total_hours: number;
    overtime_hours: number;
    attendance_count: number;
    status_distribution: StatusDistribution;
    created_at: string; // ISO datetime string
}

export const attendanceReportApiSchema = z.object({
    id: z.number(),
    employee: z.number(),
    report_type: z.enum(ReportTypeChoices),
    start_date: z.string(),
    end_date: z.string(),
    total_hours: z.number(),
    overtime_hours: z.number(),
    attendance_count: z.number(),
    status_distribution: z.record(z.string(), z.number()),
    
    created_at: z.string(),
});

export const paginatedAttendanceReportSchema = createPaginatedResponseSchema(attendanceReportApiSchema);

// ==================== EMPLOYEE SCHEDULE TYPES ====================

export const DayOfWeekChoices = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
] as const;

// Note: DayOfWeek is already defined above in Branch Attendance Setting Types,
// so we'll reuse that definition to avoid duplication if it's truly the same concept.
// If they represent different enum-like values, redefine it here.
// Assuming they are the same for now:
// export type DayOfWeek = typeof DayOfWeekChoices[number];

export interface EmployeeSchedule {
    id: number;
    employee: number; // User ID
    day_of_week: number; // 0-6 (Monday-Sunday) - assuming this mapping
    start_time: string; // Time string (HH:MM:SS)
    end_time: string; // Time string (HH:MM:SS)
    effective_start_date: string | null; // ISO date string
    effective_end_date: string | null; // ISO date string
    created_at: string; // ISO datetime string
    updated_at: string; // ISO datetime string
}

export const employeeScheduleApiSchema = z.object({
    id: z.number(),
    employee: z.number(),
    day_of_week: z.number(),
    start_time: z.string(),
    end_time: z.string(),
    effective_start_date: z.string().nullable(),
    effective_end_date: z.string().nullable(),
    created_at: z.string(),
    updated_at: z.string(),
});

export const paginatedEmployeeScheduleSchema = createPaginatedResponseSchema(employeeScheduleApiSchema);

// Helper to convert DayOfWeek string to the number used in the API (0 for Monday)
export const getDayOfWeekNumber = (dayName: DayOfWeek): number => {
    return VALID_DAYS.indexOf(dayName);
};

// Helper to convert the number from the API back to the string DayOfWeek
export const getDayOfWeekName = (dayNumber: number): DayOfWeek => {
    return VALID_DAYS[dayNumber] as DayOfWeek;
};


// ==================== KIOSK DEVICE TYPES ====================

export interface KioskDevice {
    id: number;
    branch: number | null;
    name: string;
    api_key: string; // The public key is fine
    is_active: boolean;
    created_at: string;
}

export interface KioskKeyRegenerationResponse {
    api_key: string;
    secret_key: string; // This is the ONLY place the secret key should appear
    message: string;
}

export const kioskDeviceApiSchema = z.object({
    id: z.number(),
    branch: z.number().nullable(),
    name: z.string(),
    api_key: z.string(),
    secret_key: z.string(), // Note: Including secret_key might be a security risk if not handled carefully.
    is_active: z.boolean(),
    created_at: z.string(),
});

export const paginatedKioskDeviceSchema = createPaginatedResponseSchema(kioskDeviceApiSchema);

// ==================== REQUEST/RESPONSE TYPES ====================

// Create/Update types for each model
export interface CreateAttendanceRequest {
    employee?: number;
    clock_in_out_times?: ClockInOutPair[];
    break_start_end_times?: BreakPair[];
    status?: AttendanceStatus;
    timestamp?: string;
}

export interface UpdateAttendanceRequest {
    clock_in_out_times?: ClockInOutPair[];
    break_start_end_times?: BreakPair[];
    status?: AttendanceStatus;
    timestamp?: string;
}

export interface CreatePaidLeaveRequest {
    employee: number;
    year: number;
    max_sick_leave?: number;
    max_annual_leave?: number;
    max_casual_leave?: number;
    max_holiday_pay?: number;
    max_public_holiday_pay?: number;
    carry_over?: number;
}

export interface UpdatePaidLeaveRequest {
    year?: number;
    max_sick_leave?: number;
    max_annual_leave?: number;
    max_casual_leave?: number;
    max_holiday_pay?: number;
    max_public_holiday_pay?: number;
    carry_over?: number;
}

export interface CreateLeaveRequest {
    employee?: number;
    leave_type: LeaveType;
    start_date: string;
    end_date: string;
    reason: string;
    start_time?: string | null;
    end_time?: string | null;
    is_paid?: boolean;
}

export interface UpdateLeaveRequest {
    leave_type?: LeaveType;
    start_date?: string;
    end_date?: string;
    status?: LeaveStatus; // Typically only for managers
    reason?: string;
    start_time?: string | null;
    end_time?: string | null;
    is_paid?: boolean;
}

export interface CreateHolidayRequest {
    user?: number;
    name: string;
    start_date: string;
    end_date: string;
    description?: string | null;
    // duration?: number; // Typically calculated by backend
    is_paid?: boolean;
}

export interface UpdateHolidayRequest {
    name?: string;
    start_date?: string;
    end_date?: string;
    description?: string | null;
    // duration?: number;
    is_paid?: boolean;
    status?: LeaveStatus; // Typically only for managers
}

export interface CreateGlobalHolidayRequest {
    name: string;
    start_date: string;
    end_date: string;
    description?: string | null;
    is_paid?: boolean;
    // duration?: number; // Typically calculated by backend
}

export interface UpdateGlobalHolidayRequest {
    name?: string;
    start_date?: string;
    end_date?: string;
    description?: string | null;
    is_paid?: boolean;
    // duration?: number;
}

export interface CreateEmployeeScheduleRequest {
    employee: number;
    day_of_week: number; // 0-6 mapping to DayOfWeekChoices
    start_time: string;
    end_time: string;
    effective_start_date?: string | null;
    effective_end_date?: string | null;
}

export interface UpdateEmployeeScheduleRequest {
    day_of_week?: number;
    start_time?: string;
    end_time?: string;
    effective_start_date?: string | null;
    effective_end_date?: string | null;
}

export interface CreateKioskDeviceRequest {
    branch?: number | null;
    name: string;
    is_active?: boolean;
}

export interface UpdateKioskDeviceRequest {
    branch?: number | null;
    name?: string;
    is_active?: boolean;
}

// ==================== SPECIFIC RESPONSE TYPES ====================

export interface AttendanceStatusResponse {
    employee_details: {
        email: string;
        emp_id: string;
        branch: string;
    };
    current_server_time_dhaka: string;
    history: Attendance[];
    message: string;
    is_clocked_in_today: boolean;
    is_currently_clocked_in: boolean;
    is_on_break: boolean;
    todays_attendance: Attendance | null;
}

export interface AttendanceSummary {
    employee_id: number;
    employee_emp_id: string;
    employee_email: string;
    employee_branch: string;
    total_hours: number;
    overtime_hours: number;
    present_days: number;
    absent_days: number;
}

export interface LeaveBalance {
    entitlements: {
        'Sick Leave': number;
        'Annual Leave': number;
        'Casual Leave': number;
    };
    used: {
        'Sick Leave': number;
        'Annual Leave': number;
        'Casual Leave': number;
    };
    remaining: {
        'Sick Leave': number;
        'Annual Leave': number;
        'Casual Leave': number;
    };
}

export interface HolidayBalance {
    entitlements: {
        'Personal Holiday Pay Days': number;
    };
    used: {
        'Personal Holiday Pay Days': number;
    };
    remaining: {
        'Personal Holiday Pay Days': number;
    };
}

export interface AllBalancesResponse {
    year: number;
    leave_balance: LeaveBalance;
    holiday_balance: HolidayBalance;
}

export interface DailyAttendanceRecord {
    date: string;
    day_of_week: string;
    status: string;
    clock_in: string | null;
    clock_out: string | null;
    worked_hours: number;
    overtime: number;
}

export interface AttendanceReportSummary {
    present_days: number;
    leave_days: number;
    holiday_days: number;
    absent_days: number;
    total_worked_hours: number;
    total_overtime: number;
}

export interface AttendanceReportData {
    employee_id: number;
    employee_emp_id: string;
    employee_name: string;
    employee_branch: string;
    date_range: string;
    daily_records: DailyAttendanceRecord[];
    summary: AttendanceReportSummary;
}