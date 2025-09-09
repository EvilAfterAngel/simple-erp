import { z } from 'zod';

// ===================================================================
// GENERIC HELPER SCHEMAS & INTERFACES
// ===================================================================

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

/**
 * Represents a validation error response from the API.
 */
export interface ValidationErrorResponse {
    detail?: string;
    [key: string]: string[] | string | undefined;
}


// ===================================================================
// ENUMS, CONSTANTS, AND LITERAL TYPES
// ===================================================================

export const AttendanceStatusChoices = [
    "Present", "Absent", "Holiday", "Unpaid Holiday", "Off Day", "Sick Leave",
    "Annual Leave", "Casual Leave", "Unpaid Leave", "Paid Holiday", "Paid Leave", "Global Holiday",
] as const;
export type AttendanceStatus = typeof AttendanceStatusChoices[number];

export const LeaveTypeChoices = [
    "Sick Leave", "Annual Leave", "Casual Leave", "Unpaid Leave",
] as const;
export type LeaveType = typeof LeaveTypeChoices[number];

export const LeaveStatusChoices = ['Pending', 'Approved', 'Rejected'] as const;
export type LeaveStatus = typeof LeaveStatusChoices[number];

export const ReportTypeChoices = ['daily', 'weekly', 'monthly'] as const;
export type ReportType = typeof ReportTypeChoices[number];

export const VALID_DAYS = [
    "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
] as const;
export type DayOfWeek = typeof VALID_DAYS[number];


// ===================================================================
// 1. BASE ZOD SCHEMAS & INTERFACES (Building Blocks)
// ===================================================================

// --- Attendance Primitives ---
export const clockInOutPairSchema = z.object({
    clock_in: z.string().datetime().nullable(),
    clock_out: z.string().datetime().nullable(),
});

export const breakPairSchema = z.object({
    break_start: z.string().datetime(),
    break_end: z.string().datetime().nullable(),
});

export interface ClockInOutPair extends z.infer<typeof clockInOutPairSchema> {}
export interface BreakPair extends z.infer<typeof breakPairSchema> {}

// --- Single Source of Truth for the API's Attendance Object ---
export const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    branch: z.string(),
    clock_in_out_times: z.array(clockInOutPairSchema),
    break_start_end_times: z.array(breakPairSchema),
    status: z.enum(AttendanceStatusChoices),
    timestamp: z.string().datetime(),
    last_modified: z.string().datetime(),
    total_hours: z.number(),
    overtime_hours: z.number(),
});
export type AttendanceFromAPI = z.infer<typeof attendanceApiSchema>;


// ===================================================================
// 2. COMPOSITE ZOD SCHEMAS (Schemas that use other schemas)
// ===================================================================

// This schema depends on `attendanceApiSchema`, so it must be defined after.
export const employeeSummaryApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    branch_name: z.string(),
    total_hours: z.number().nullable(),
    overtime_hours: z.number().nullable(),
    attendance_record_count: z.number(),
    attendances: z.array(attendanceApiSchema),
});


// ===================================================================
// 3. UI-FACING INTERFACES (Clean models for components)
// ===================================================================

export interface Attendance {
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
    clockInOutTimes: ClockInOutPair[];
    breakStartEndTimes: BreakPair[];
}

export interface EmployeeSummary {
    id: number;
    empId: string;
    email: string;
    branchName: string;
    totalHours: number | null;
    overtimeHours: number | null;
    attendanceRecordCount: number;
    attendances: Attendance[]; // Note: this uses the UI-facing Attendance interface
}


// ===================================================================
// FULL ZOD SCHEMAS & INTERFACES FOR ALL OTHER MODELS
// ===================================================================

// --- Leave ---
export const leaveApiSchema = z.object({
    id: z.number(),
    employee: z.number(),
    leave_type: z.enum(LeaveTypeChoices),
    start_date: z.string(),
    end_date: z.string(),
    status: z.enum(LeaveStatusChoices),
    reason: z.string(),
    created_at: z.string().datetime(),
    updated_at: z.string().datetime(),
    approved_by: z.number().nullable(),
    approval_date: z.string().datetime().nullable(),
    year: z.number(),
    start_time: z.string().nullable(),
    end_time: z.string().nullable(),
    is_paid: z.boolean(),
});
export interface Leave extends z.infer<typeof leaveApiSchema> {}

// --- Holiday ---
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
export interface Holiday extends z.infer<typeof holidayApiSchema> {}

// --- Global Holiday ---
export const globalHolidayApiSchema = z.object({
    id: z.number(),
    name: z.string(),
    start_date: z.string(),
    end_date: z.string(),
    description: z.string().nullable(),
    is_paid: z.boolean(),
    duration: z.number(),
});
export interface GlobalHoliday extends z.infer<typeof globalHolidayApiSchema> {}

// --- Paid Leave Entitlements ---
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
export interface PaidLeave extends z.infer<typeof paidLeaveApiSchema> {}

// --- Attendance Report ---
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
    created_at: z.string().datetime(),
});
export interface AttendanceReport extends z.infer<typeof attendanceReportApiSchema> {}

// --- Employee Schedule ---
export const employeeScheduleApiSchema = z.object({
    id: z.number(),
    employee: z.number(),
    day_of_week: z.number().min(0).max(6),
    start_time: z.string(),
    end_time: z.string(),
    effective_start_date: z.string().nullable(),
    effective_end_date: z.string().nullable(),
    created_at: z.string().datetime(),
    updated_at: z.string().datetime(),
});
export interface EmployeeSchedule extends z.infer<typeof employeeScheduleApiSchema> {}


// ===================================================================
// ALL PAGINATED SCHEMAS
// ===================================================================

export const paginatedAttendanceSchema = createPaginatedResponseSchema(attendanceApiSchema);
export const paginatedEmployeeSummarySchema = createPaginatedResponseSchema(employeeSummaryApiSchema);
export const paginatedLeaveSchema = createPaginatedResponseSchema(leaveApiSchema);
export const paginatedHolidaySchema = createPaginatedResponseSchema(holidayApiSchema);
export const paginatedGlobalHolidaySchema = createPaginatedResponseSchema(globalHolidayApiSchema);
export const paginatedPaidLeaveSchema = createPaginatedResponseSchema(paidLeaveApiSchema);
export const paginatedAttendanceReportSchema = createPaginatedResponseSchema(attendanceReportApiSchema);
export const paginatedEmployeeScheduleSchema = createPaginatedResponseSchema(employeeScheduleApiSchema);


// ===================================================================
// REQUEST & RESPONSE BODY INTERFACES
// ===================================================================

export interface SetApprovalStatusRequest {
    action: 'approve' | 'reject';
}

export interface ApprovalStatistics {
    pending_leaves: number;
    pending_holidays: number;
    approval_rate: number;
}

export interface CreateLeaveRequest {
    leave_type: LeaveType;
    start_date: string;
    end_date: string;
    reason: string;
    start_time?: string | null;
    end_time?: string | null;
    is_paid?: boolean;
}
// You can add other specific request/response types here as needed


// ===================================================================
// FILTER INTERFACES FOR API ACTIONS
// ===================================================================

export interface ManagerLeaveRequestFilters {
    employee_id?: number;
    status?: LeaveStatus;
    leave_type?: LeaveType;
    page?: number;
    page_size?: number;
}

export interface ManagerHolidayRequestFilters {
    user_id?: number;
    status?: LeaveStatus;
    page?: number;
    page_size?: number;
}

export interface AttendanceReportFilters {
    employee?: number;
    report_type?: ReportType;
    start_date__gte?: string;
    start_date__lte?: string;
    page?: number;
    page_size?: number;
}
// You can add other specific filter types here as needed