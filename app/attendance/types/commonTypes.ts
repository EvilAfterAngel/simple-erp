//app\attendance\types\commonTypes.ts
import { z } from 'zod';

export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface ValidationErrorResponse {
    detail?: string;
    [key: string]: string[] | string | undefined;
}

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

export const AttendanceStatusChoices = [
  "Present",
  "Absent",
  "Holiday",
  "Unpaid Holiday",
  "Off Day",
  "Sick Leave",
  "Annual Leave",
  "Casual Leave",
  "Unpaid Leave",
  "Paid Holiday",
  "Paid Leave",
  "Global Holiday",
] as const;
export type AttendanceStatus = typeof AttendanceStatusChoices[number];

export const LeaveTypeChoices = [
  "Sick Leave",
  "Annual Leave",
  "Casual Leave",
  "Unpaid Leave",
] as const;

export type LeaveType = typeof LeaveTypeChoices[number];

export const LeaveStatusChoices = [ 'Pending', 'Approved', 'Rejected' ] as const;
export type LeaveStatus = typeof LeaveStatusChoices[number];

export interface BranchAttendanceSetting {
    id: number;
    branch: number;
    branch_name: string;
    clock_in_time: string;
    clock_out_time: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    off_days: string | null;
}

export const branchAttendanceSettingApiSchema = z.object({
    id: z.number(),
    branch: z.number(),
    branch_name: z.string(),
    clock_in_time: z.string().regex(/^\d{2}:\d{2}:\d{2}$/),
    clock_out_time: z.string().regex(/^\d{2}:\d{2}:\d{2}$/),
    is_active: z.boolean(),
    created_at: z.string().datetime(),
    updated_at: z.string().datetime(),
    off_days: z.string().nullable(),
});

export const paginatedBranchAttendanceSettingSchema = createPaginatedResponseSchema(branchAttendanceSettingApiSchema);

export interface ClockInOutPair {
    clock_in: string | null;
    clock_out: string | null;
}

export interface BreakPair {
    break_start: string;
    break_end: string;
}

export interface Attendance {
    id: number;
    date: string;
    emp_id: string;
    email: string;
    branch: string;
    clock_in: string | null;
    clockOut: string | null;
    breakTime: string | null;
    status: AttendanceStatus;
    totalHours: number;
}

export const clockInOutPairSchema = z.object({
    clock_in: z.string().datetime().nullable(),
    clock_out: z.string().datetime().nullable(),
});

export const breakPairSchema = z.object({
    break_start: z.string().datetime(),
    break_end: z.string().datetime(),
});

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
    overtime_hours: z.number(),
    total_hours: z.number(),
    // Add 'date' field here if it's actually part of the API response,
    // or create a mapping logic when converting API data to the UI-facing `Attendance` interface.
    // If `date` is *not* in the API response, you'll need to derive it from `timestamp` or `clock_in_out_times[0].clock_in`.
    date: z.string().optional(), // If the API actually returns a date field
});

export const paginatedAttendanceSchema = createPaginatedResponseSchema(attendanceApiSchema);


export interface PaidLeave {
    id: number;
    employee: number;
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

export interface Leave {
    id: number;
    employee: number;
    leave_type: LeaveType;
    start_date: string;
    end_date: string;
    status: LeaveStatus;
    reason: string;
    created_at: string;
    updated_at: string;
    approved_by: number | null;
    approval_date: string | null;
    year: number;
    start_time: string | null;
    end_time: string | null;
    is_paid: boolean;
}

export const leaveApiSchema = z.object({
  id: z.number(),
  employee: z.number(),
  leave_type: z.enum(LeaveTypeChoices, {
    error: "Please select a valid leave type.",
  }),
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

export const paginatedLeaveSchema = createPaginatedResponseSchema(leaveApiSchema);

export interface Holiday {
    id: number;
    user: number;
    name: string;
    start_date: string;
    end_date: string;
    description: string | null;
    approved_by: number | null;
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

export interface GlobalHoliday {
    id: number;
    name: string;
    start_date: string;
    end_date: string;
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
export interface EmployeeSchedule {
    id: number;
    employee: number;
    day_of_week: number;
    start_time: string;
    end_time: string;
    effective_start_date: string | null;
    effective_end_date: string | null;
    created_at: string;
    updated_at: string;
}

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

export const paginatedEmployeeScheduleSchema = createPaginatedResponseSchema(employeeScheduleApiSchema);

export interface CreateLeaveRequest {
    leave_type: LeaveType;
    start_date: string;
    end_date: string;
    reason: string;
    start_time?: string | null;
    end_time?: string | null;
    is_paid?: boolean;
}

export interface CreateHolidayRequest {
    name: string;
    start_date: string;
    end_date: string;
    description?: string | null;
    is_paid?: boolean;
}

export interface AttendanceStatusResponse {
    employee_details: {
        email: string;
        emp_id: string;
        branch: string;
    };
    current_server_time_dhaka: string;
    history: Attendance[];
    message: string;
    is_currently_clocked_in: boolean;
    is_on_break: boolean;
    todays_attendance: Attendance | null;
}

export interface LeaveBalance {
    entitlements: Record<LeaveType, number>;
    used: Record<LeaveType, number>;
    remaining: Record<LeaveType, number>;
}

export interface HolidayBalance {
    entitlements: { 'Personal Holiday Pay Days': number };
    used: { 'Personal Holiday Pay Days': number };
    remaining: { 'Personal Holiday Pay Days': number };
}

export interface AllBalancesResponse {
    year: number;
    leave_balance: LeaveBalance;
    holiday_balance: HolidayBalance;
}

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
    employee: number;
    report_type: ReportType;
    start_date: string;
    end_date: string;
    total_hours: number;
    overtime_hours: number;
    attendance_count: number;
    status_distribution: StatusDistribution;
    created_at: string;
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
    created_at: z.string().datetime(),
});

export const paginatedAttendanceReportSchema = createPaginatedResponseSchema(attendanceReportApiSchema);