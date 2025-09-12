// types/dashboardTypes.ts
import { z } from 'zod';

export const monthlySummarySchema = z.object({
  month: z.string(),
  "Total Hours": z.number(),
  "Overtime": z.number(),
});

// Define the type from the schema
export type MonthlySummary = z.infer<typeof monthlySummarySchema>;

// Base schemas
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

// Clock in/out times
export const clockInOutTimeSchema = z.object({
  clock_in: z.string(), // ISO string
  clock_out: z.string().nullable(), // ISO string, can be null
});

export const breakTimeSchema = z.object({
  break_start: z.string().optional(), // ISO string
  break_end: z.string().nullable().optional(), // ISO string, can be null
});

// Attendance schema
export const attendanceSchema = z.object({
  id: z.number(),
  emp_id: z.string(),
  email: z.string().email(),
  branch: z.string(),
  clock_in_out_times: z.array(clockInOutTimeSchema),
  break_start_end_times: z.array(breakTimeSchema),
  status: z.string(), // Using a generic string as the enum can be long
  timestamp: z.string(), // ISO string
  last_modified: z.string(), // ISO string
  total_hours: z.number(),
  overtime_hours: z.number(),
});

// Dashboard stats schema
export const dashboardStatsSchema = z.object({
  total_employees: z.number(),
  present_today: z.number(),
  absent_today: z.number(),
  late_today: z.number(),
  total_hours_month: z.number(), // CHANGED from total_hours_this_month
  overtime_hours_month: z.number(), // CHANGED from overtime_hours_this_month
});

// Recent attendance schema (This remains correct)
export const recentAttendanceSchema = z.object({
  employee_name: z.string(),
  employee_emp_id: z.string(),
  employee_email: z.string().email(),
  employee_branch_name: z.string().nullable(),
  attendance_status_display: z.string(),
  clock_in_time_display: z.string().nullable(),
  clock_out_time_display: z.string().nullable(),
  total_hours: z.number(),
  timestamp: z.string(), // ISO string
});

// Monthly summary schema (Corrected to match EmployeeMonthlySummarySerializer)
export const employeeMonthlySummarySchema = z.object({
  id: z.number(),
  email: z.string().email(),
  full_name: z.string(),
  branch_name: z.string().nullable(),
  total_hours_current_month: z.number(),
  overtime_hours_current_month: z.number(),
});

// Employee attendance details schema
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

// API response schemas
export const dashboardSummaryResponseSchema = dashboardStatsSchema;
export const recentAttendanceResponseSchema = z.array(recentAttendanceSchema);
export const employeeListResponseSchema = z.array(employeeMonthlySummarySchema);
export const employeeAttendanceResponseSchema = employeeAttendanceDetailsSchema;

// Query parameter schema
export const attendanceQueryParamsSchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  branch: z.string().optional(),
  search: z.string().optional(),
  ordering: z.string().optional(),
});

// Error response schema
export const apiErrorResponseSchema = z.object({
  error: z.string().optional(),
  details: z.record(z.array(z.string())).optional(),
  message: z.string().optional(),
  statusText: z.string().optional(),
});

// TypeScript interfaces derived from Zod schemas
export type Branch = z.infer<typeof branchSchema>;
export type Employee = z.infer<typeof employeeSchema>;
export type ClockInOutTime = z.infer<typeof clockInOutTimeSchema>;
export type BreakTime = z.infer<typeof breakTimeSchema>;
export type Attendance = z.infer<typeof attendanceSchema>;
export type DashboardStats = z.infer<typeof dashboardStatsSchema>;
export type RecentAttendance = z.infer<typeof recentAttendanceSchema>;
export type EmployeeMonthlySummary = z.infer<typeof employeeMonthlySummarySchema>;
export type EmployeeAttendanceDetails = z.infer<typeof employeeAttendanceDetailsSchema>;
export type DashboardSummaryResponse = z.infer<typeof dashboardSummaryResponseSchema>;
export type RecentAttendanceResponse = z.infer<typeof recentAttendanceResponseSchema>;
export type EmployeeListResponse = z.infer<typeof employeeListResponseSchema>;
export type EmployeeAttendanceResponse = z.infer<typeof employeeAttendanceResponseSchema>;
export type AttendanceQueryParams = z.infer<typeof attendanceQueryParamsSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;