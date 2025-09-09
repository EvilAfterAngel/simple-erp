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
}

export interface EmployeeSummary {
  id: number;
  emp_id: string;
  email: string;
  branch_name: string;
  total_hours: number;
  overtime_hours: number;
  attendance_record_count: number;
  attendances: AttendanceRecord[];
  present_days?: number;
  absent_days?: number;
  late_days?: number;
}

export interface PaginatedEmployeeSummaryResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmployeeSummary[];
}