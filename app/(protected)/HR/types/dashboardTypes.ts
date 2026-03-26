// app\(protected)\HR\types\dashboardTypes.ts
import { z } from 'zod';

// ============================================================================
// 1. CORE DATA MODELS
// ============================================================================

export const branchSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export const employeeSchema = z.object({
  id: z.number(),
  emp_id: z.string(),
  full_name: z.string(),
  email: z.string().email(),
  branch: branchSchema.nullable().optional(),
  is_active: z.boolean(),
  first_name: z.string(),
  last_name: z.string(),
});

// ============================================================================
// 2. ATTENDANCE-RELATED MODELS - UPDATED DATETIME VALIDATION
// ============================================================================

// More flexible datetime validation that accepts timezone offsets
const flexibleDateTimeSchema = z.string().refine(
  (val) => !isNaN(Date.parse(val)), 
  { message: "Invalid datetime string" }
);

export const clockInOutTimeSchema = z.object({
  clock_in: flexibleDateTimeSchema,
  clock_out: flexibleDateTimeSchema.nullable(),
});

export const breakTimeSchema = z.object({
  break_start: flexibleDateTimeSchema.optional(),
  break_end: flexibleDateTimeSchema.nullable().optional(),
});

export const attendanceSchema = z.object({
  id: z.number(),
  emp_id: z.string(),
  email: z.string().email(),
  branch: z.string(),
  clock_in_out_times: z.array(clockInOutTimeSchema),
  break_start_end_times: z.array(breakTimeSchema),
  status: z.string(),
  timestamp: flexibleDateTimeSchema,  // UPDATED: from .datetime()
  last_modified: flexibleDateTimeSchema,  // UPDATED: from .datetime()
  total_hours: z.number(),
  overtime_hours: z.number(),
});

// ============================================================================
// 3. DASHBOARD-SPECIFIC SCHEMAS - UPDATED FIELD NAMES
// ============================================================================

export const hrDashboardStatsSchema = z.object({
  total_employees: z.number(),
  present_on_end_date: z.number(),
  absent_on_end_date: z.number(),
  late_on_end_date: z.number(),
  total_hours_in_range: z.number(),
  overtime_hours_in_range: z.number(),
});

export const recentAttendanceRecordSchema = z.object({
  employee_name: z.string(),
  employee_emp_id: z.string(),
  employee_email: z.string().email(),
  employee_branch_name: z.string().nullable(),
  attendance_status_display: z.string(),
  clock_in_time_display: z.string().nullable(),
  clock_out_time_display: z.string().nullable(),
  total_hours: z.number(),
  timestamp: flexibleDateTimeSchema,  // UPDATED: from .datetime()
});

export const monthlyHoursDataSchema = z.object({
  month: z.string(),
  "Total Hours": z.number(),
  "Overtime": z.number(),
});

// ============================================================================
// 4. EMPLOYEE PAGE SCHEMAS
// ============================================================================

export const employeeMonthlySummarySchema = z.object({
  id: z.number(),
  email: z.string().email(),
  full_name: z.string(),
  branch_name: z.string().nullable(),
  total_hours_current_month: z.number(),
  overtime_hours_current_month: z.number(),
});

export const employeeAttendanceDetailsSchema = z.object({
  employee_details: z.object({
    id: z.number(),
    emp_id: z.string(),
    full_name: z.string(),
    email: z.string().email(),
    branch: z.string(),
  }),
  attendance_log: z.array(attendanceSchema),
  message: z.string(),
  is_currently_clocked_in: z.boolean(),
  is_on_break: z.boolean(),
  todays_attendance: attendanceSchema.nullable(),
});

// ============================================================================
// 5. API RESPONSE & UTILITY SCHEMAS
// ============================================================================

// API Response Schemas
export const dashboardSummaryResponseSchema = hrDashboardStatsSchema;
export const recentAttendanceResponseSchema = z.array(recentAttendanceRecordSchema);
export const monthlyHoursChartDataResponseSchema = z.array(monthlyHoursDataSchema);
export const employeeListResponseSchema = z.array(employeeMonthlySummarySchema);
export const employeeAttendanceResponseSchema = employeeAttendanceDetailsSchema;

// Query Parameter Schema
export const attendanceQueryParamsSchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  branch: z.string().optional(),
  search: z.string().optional(),
  ordering: z.string().optional(),
});

// Error Response Schema
export const apiErrorResponseSchema = z.object({
  error: z.string().optional(),
  details: z.record(z.string(), z.array(z.string())).optional(),
  message: z.string().optional(),
  statusText: z.string().optional(),
});

// ============================================================================
// 6. EXPORTED TYPESCRIPT TYPES - UPDATED
// ============================================================================

// Core Models
export type Branch = z.infer<typeof branchSchema>;
export type Employee = z.infer<typeof employeeSchema>;
export type Attendance = z.infer<typeof attendanceSchema>;

// Dashboard-Specific Types - UPDATED FIELD NAMES
export type HRDashboardStats = z.infer<typeof hrDashboardStatsSchema>;
export type RecentAttendanceRecord = z.infer<typeof recentAttendanceRecordSchema>;
export type MonthlyHoursData = z.infer<typeof monthlyHoursDataSchema>;

// Other Page Types
export type EmployeeMonthlySummary = z.infer<typeof employeeMonthlySummarySchema>;
export type EmployeeAttendanceDetails = z.infer<typeof employeeAttendanceDetailsSchema>;

// Utility Types
export type AttendanceQueryParams = z.infer<typeof attendanceQueryParamsSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;