// app/attendance/types/ManagerattendanceTypes.ts

import { z } from 'zod';
import { 
    attendanceApiSchema, 
    createPaginatedResponseSchema, 
    LeaveStatus, 
    LeaveType, 
    ReportType,
    Leave,
    Holiday,
    AttendanceReport,
    EmployeeSchedule,
    paginatedEmployeeScheduleSchema,
} from './commonTypes';

// Re-exporting all user types makes them available to manager/admin components
export * from './UsersattendanceTypes';

export type AttendanceFromAPI = z.infer<typeof attendanceApiSchema>;

// ===================================================================
// NEW: Define a clean, consistent, UI-facing interface for display.
// This is what our components will actually use.
// ===================================================================
export interface Attendance {
    id: number;
    empId: string;
    email: string;
    branch: string;
    status: string;
    timestamp: string;
    lastModified: string;
    totalHours: number;
    overtimeHours: number;
    firstClockIn: string | null;
    lastClockOut: string | null;
    clockInOutTimes: { clock_in: string | null; clock_out: string | null; }[];
    breakStartEndTimes: { break_start: string; break_end: string; }[];
}

export interface SetApprovalStatusRequest {
    action: 'approve' | 'reject';
}

export interface ApprovalStatistics {
    pending_leaves: number;
    pending_holidays: number;
    approval_rate: number;
}

export interface EmployeeSummary {
    id: number;
    empId: string;
    email: string;
    branchName: string;
    totalHours: number | null;
    overtimeHours: number | null;
    attendanceRecordCount: number;
    attendances: Attendance[];
}

// ===================================================================
// ZOD SCHEMAS FOR VALIDATION
// ===================================================================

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

export const paginatedEmployeeSummarySchema = createPaginatedResponseSchema(employeeSummaryApiSchema);


// ===================================================================
// FILTER INTERFACES FOR API ACTIONS
// ===================================================================

/**
 * Filters for fetching lists of pending approval items.
 */
export interface ApprovalListFilters {
    status?: LeaveStatus;
    page?: number;
    page_size?: number;
}

/**
 * Filters for fetching leave requests (for approval or history).
 */
export interface ManagerLeaveRequestFilters {
    employee_id?: number;
    status?: LeaveStatus;
    leave_type?: LeaveType;
    page?: number;
    page_size?: number;
}

/**
 * Filters for fetching holiday requests (for approval or history).
 */
export interface ManagerHolidayRequestFilters {
    user_id?: number;
    status?: LeaveStatus;
    page?: number;
    page_size?: number;
}

/**
 * Filters for the getAttendanceRecords action.
 */
export interface AttendanceRecordFilters {
    employee?: number;
    timestamp__date__gte?: string;
    timestamp__date__lte?: string;
    page?: number;
    page_size?: number;
}

/**
 * Filters for fetching attendance reports.
 */
export interface AttendanceReportFilters {
    employee?: number;
    report_type?: ReportType;
    start_date__gte?: string;
    start_date__lte?: string;
    page?: number;
    page_size?: number;
}

/**
 * Filters for the getEmployeeSummaries action.
 */
export interface EmployeeSummaryFilters {
    page?: number;
    page_size?: number;
}

/**
 * Filters for the getEmployeeSchedulesList action.
 */
export interface EmployeeScheduleListFilters {
    employee?: number;
    page?: number;
    page_size?: number;
}