// types/attendance.ts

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

export interface AggregatedAttendance {
  employee_id: number;
  emp_id: string;
  email: string;
  branch: string;
  total_hours: number;
  overtime_hours: number;
  attendance_record_count: number;
  attendances: Attendance[];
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
  is_clocked_in_today: boolean;
  is_currently_clocked_in: boolean;
  is_on_break: boolean;
  todays_attendance: Attendance | null;
}

export interface Leave {
  id: number;
  employee: number;
  employee_email: string;
  leave_type: 'Sick Leave' | 'Annual Leave' | 'Casual Leave' | 'Unpaid Leave';
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  status: 'Pending' | 'Approved' | 'Rejected';
  reason: string;
  created_at: string;
  updated_at: string;
  approved_by: number | null;
  approved_by_email: string | null;
  approval_date: string | null;
  year: number;
  duration: number; 
}

export interface LeaveCreatePayload {
  leave_type: 'Sick Leave' | 'Annual Leave' | 'Casual Leave' | 'Unpaid Leave';
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  reason: string;
}
export interface LeaveBalance {
  year: number;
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

export interface Holiday {
  id: number;
  user: number; // User ID
  user_email: string;
  name: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  description: string | null;
  approved_by: number | null;
  approved_by_email: string | null;
  duration: number;
  is_paid: boolean;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface GlobalHoliday {
  id: number;
  name: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  description: string | null;
  is_paid: boolean;
  duration: number;
}

export interface HolidayBalance {
  year: number;
  entitlements: { 'Personal Holiday Pay Days': number };
  used: { 'Personal Holiday Pay Days': number };
  remaining: { 'Personal Holiday Pay Days': number };
}

export interface HolidayTotalsByYear {
  [year: number]: [number, number]; // [paid_days, unpaid_days]
}

export interface HolidayTotalsOverall {
  paid: number;
  unpaid: number;
}

export interface PaidLeaveEntitlement {
  id: number;
  employee: number; // User ID
  employee_email: string;
  year: number;
  max_sick_leave: number;
  max_annual_leave: number;
  max_casual_leave: number;
  max_holiday_pay: number;
  max_public_holiday_pay: number;
  carry_over: number;
}

export interface DailyReportRecord {
  date: string; // YYYY-MM-DD
  day_of_week: string; // e.g., 'Monday'
  status: string; // This can be a wide range of statuses from the backend logic
  clock_in: string | null; // HH:MM:SS
  clock_out: string | null; // HH:MM:SS
  worked_hours: string; // Timedelta as string, e.g., "8:00:00"
  overtime: string; // Timedelta as string
}

export interface ReportSummary {
  total_days: number;
  present_days: number;
  late_days: number;
  early_departure_days: number;
  absent_days: number;
  leave_days: number;
  holiday_days: number;
  total_scheduled_hours: string; // Timedelta as string
  total_worked_hours: string; // Timedelta as string
  total_overtime: string; // Timedelta as string
}

export interface EmployeeAttendanceReport {
  employee_id: number;
  employee_emp_id: string;
  employee_name: string;
  employee_branch: string;
  date_range: string; // "YYYY-MM-DD to YYYY-MM-DD"
  daily_records: DailyReportRecord[];
  summary: ReportSummary;
}

export interface CombinedBalanceResponse {
  year: number;
  leave_balance: {
    entitlements: { 'Sick Leave': number; 'Annual Leave': number; 'Casual Leave': number; };
    used: { 'Sick Leave': number; 'Annual Leave': number; 'Casual Leave': number; };
    remaining: { 'Sick Leave': number; 'Annual Leave': number; 'Casual Leave': number; };
  };
  holiday_balance: {
    entitlements: { 'Personal Holiday Pay Days': number };
    used: { 'Personal Holiday Pay Days': number };
    remaining: { 'Personal Holiday Pay Days': number };
  };
}