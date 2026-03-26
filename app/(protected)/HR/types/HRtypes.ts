//app\(protected)\HR\types\HRtypes.ts

interface NestedAttendanceRecord {
  id: number;
  timestamp: string;
  clock_in: string | null;
  clock_out: string | null;
  total_hours: number;
  status: string;
}

export interface ClockInOutTime {
  clock_in: string | null;
  clock_out: string | null;
}

export interface BreakTime {
  break_start: string | null;
  break_end: string | null;
}

export interface AttendanceRecord {
  id: number;
  emp_id: string;
  email: string;
  branch: string;
  clock_in_out_times: ClockInOutTime[];
  break_start_end_times: BreakTime[];
  status: string;
  timestamp: string;
  last_modified: string;
  total_hours: number;
  overtime_hours: number;
  clock_in: string | null;
  clock_out: string | null;
}

export interface EmployeeSummary {
  id: number;
  emp_id: string;
  email: string;
  branch_name: string;
  total_hours: number | null;
  overtime_hours: number | null;
  present_days: number | null;
  absent_days: number | null;
  late_days: number | null;
  attendance_record_count: number;
  attendances: NestedAttendanceRecord[];
}

export interface PaginatedEmployeeSummaryResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmployeeSummary[];
}

export interface EmployeeDetails {
  id: number;
  emp_id: string;
  full_name: string;
  email: string;
  branch: string;
}

export interface EmployeeAttendanceDetail {
  employee_details: EmployeeDetails;
  attendance_log: AttendanceRecord[];
  message: string;
  is_currently_clocked_in: boolean;
  is_on_break: boolean;
  todays_attendance: AttendanceRecord | null;
}

export interface ClockInOutPair {
  clock_in: string;
  clock_out: string | null;
}

export interface BreakPair {
  break_start: string;
  break_end: string | null;
}

export interface Attendance {
  id: number;
  emp_id: string;
  email: string;
  branch: string;
  clock_in_out_times: ClockInOutPair[];
  break_start_end_times: BreakPair[];
  status: 'Present' | 'Absent' | 'Holiday' | 'Unpaid Holiday' | 'Off Day' | 'Sick Leave' | 'Annual Leave' | 'Casual Leave' | 'Unpaid Leave' | 'Paid Holiday' | 'Paid Leave' | 'Global Holiday';
  timestamp: string;
  last_modified: string;
  total_hours: number;
  overtime_hours: number;
}

export interface PaginatedEmployeeList {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmployeeListItem[];
}

export interface EmployeeListItem {
  id: number;
  email: string;
  full_name: string;
  branch_name: string;
  total_hours_current_month: number;
  overtime_hours_current_month: number;
}

export interface BreakStartEndTime {
  break_start: string;
  break_end: string | null;
}

export interface EmployeeAttendanceReport {
  employee_details: {
    id: number;
    emp_id: string;
    full_name: string;
    email: string;
    branch: string;
  };
  attendance_log: AttendanceRecord[];
  message: string;
  is_currently_clocked_in: boolean;
  is_on_break: boolean;
  todays_attendance: AttendanceRecord | null;
}

export interface GetEmployeeAttendancesOptions {
  page?: number;
  search?: string;
  branch?: number;
  ordering?: string;
  page_size?: number;
}

export interface GetEmployeeAttendanceByIdOptions {
  start_date?: string;
  end_date?: string;
}

export interface Employee {
    last_name: string;
    first_name: string;
    id: number;
    email: string;
    full_name: string;
    branch_name: string;
}

export interface BaseGlobalHoliday {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  description: string | null;
  is_paid: boolean;
  duration: number;
}

export interface GlobalHoliday extends BaseGlobalHoliday {
}

export interface PaginatedGlobalHolidayResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: GlobalHoliday[];
}

export interface GlobalHolidayFormData {
  name: string;
  start_date: string;
  end_date: string;
  description?: string;
  is_paid: boolean;
}

export interface CheckExistingGlobalHolidayRequest {
  date: string;
}

export interface CheckExistingGlobalHolidayResponse {
  exists: boolean;
}

export type GlobalHolidayTotalsResponse = {
  [year: string]: [number, number];
};

export interface LeaveRequest {
  id: number;
  employee_email: string;
  leave_type: 'Sick Leave' | 'Annual Leave' | 'Casual Leave' | 'Unpaid Leave';
  start_date: string;
  end_date: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason: string;
  approved_by_email: string | null;
  duration: number;
}

export interface PaginatedLeaveRequestResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: LeaveRequest[];
}

export interface HolidayRequest {
  id: number;
  user_email: string;
  name: string;
  start_date: string;
  end_date: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  description: string | null;
  approved_by_email: string | null;
  duration: number;
  is_paid: boolean;
}

export interface PaginatedHolidayRequestResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: HolidayRequest[];
}

export type ApprovalRequest = (
  | (LeaveRequest & { request_type: 'Leave'; employee_email: string; })
  | (HolidayRequest & { request_type: 'Holiday'; employee_email: string; })
);

export interface PaginatedApprovalRequestResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ApprovalRequest[];
}

export interface ApprovalStatistics {
  pending_leaves: number;
  pending_holidays: number;
  approval_rate: number;
}

export type SetStatusPayload = {
  action: 'approve' | 'reject';
};

export interface EmployeeListItem {
  id: number;
  email: string;
  full_name: string;
}

export interface PaidLeave {
  id: number;
  employee: number;
  employee_email: string;
  year: number;
  max_sick_leave: number;
  max_annual_leave: number;
  max_casual_leave: number;
  max_holiday_pay: number;
  max_public_holiday_pay: number;
  carry_over: number;
}

export interface PaginatedPaidLeaveResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PaidLeave[];
}

export interface PaidLeaveFormData {
  employee: number | null;
  year: number;
  max_sick_leave: number;
  max_annual_leave: number;
  max_casual_leave: number;
  max_holiday_pay: number;
  carry_over: number;
}