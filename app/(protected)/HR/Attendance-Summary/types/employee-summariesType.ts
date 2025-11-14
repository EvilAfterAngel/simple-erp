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