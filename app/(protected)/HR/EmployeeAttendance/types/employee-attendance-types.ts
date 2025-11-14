// app/HR-Department/EmployeeAttendance/types/employee-attendance-types.ts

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

export interface ClockInOutTime {
  clock_in: string;
  clock_out: string | null;
}

export interface BreakStartEndTime {
  break_start: string;
  break_end: string | null;
}

export interface AttendanceRecord {
  id: number;
  emp_id: string;
  email: string;
  branch: string;
  clock_in_out_times: ClockInOutTime[];
  break_start_end_times: BreakStartEndTime[];
  status: string;
  timestamp: string;
  last_modified: string;
  total_hours: number;
  overtime_hours: number;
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