// app/(protected)/HR/payroll-management/types/payroll-types.ts

import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";

// ============ BASE TYPES ============
export interface AuditFields {
  created_at: string;
  updated_at: string;
  created_by?:
    | {
        id: number;
        full_name: string;
        email: string;
      }
    | string;
  updated_by?:
    | {
        id: number;
        full_name: string;
        email: string;
      }
    | string;
  is_active: boolean;
  deleted_at?: string | null;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface FilterParams {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: string;
  is_active?: boolean;
  status?: string;
  period?: number;
  employee?: number;
}

// ============ EMPLOYEE TYPES ============
export interface EmployeeDetails {
  id: number;
  full_name: string;
  emp_id: string;
  email: string;
  department: string;
  designation: string;
  basic_salary: string | number;
  is_active: boolean;
  branch?: number | { id: number; name: string };
  created_at?: string;
  updated_at?: string;
}

// ============ PAYROLL PERIOD TYPES ============
export interface PayrollPeriod extends AuditFields {
  id: number;
  month: number;
  year: number;
  month_display: string;
  name: string;
  is_locked: boolean;
}

export interface CreatePayrollPeriodPayload {
  month: number;
  year: number;
  is_locked?: boolean;
}

export interface UpdatePayrollPeriodPayload {
  is_locked?: boolean;
}

// ============ ALLOWANCE & DEDUCTION TYPES ============
export interface Allowance extends AuditFields {
  id: number;
  name: string;
  description: string;
}

export interface Deduction extends AuditFields {
  id: number;
  name: string;
  description: string;
}

export interface SalaryStructureAllowance {
  id: number;
  allowance: number;
  allowance_name: string;
  is_percentage: boolean;
  value: number;
  rule_description?: string;
}

export interface SalaryStructureDeduction {
  id: number;
  deduction: number;
  deduction_name: string;
  is_percentage: boolean;
  value: number;
  rule_description?: string;
}

// ============ SALARY STRUCTURE TYPES ============
export interface SalaryStructure extends AuditFields {
  id: number;
  employee: number;
  employee_details?: EmployeeDetails;
  basic_salary: string | number;
  overtime_multiplier: string | number;
  overtime_rate: string | number | null;
  working_days_per_month: number;
  hours_per_day: string | number;
  bonus_percentage: string | number;
  bonus_months: string;
  effective_start_date: string;
  effective_end_date: string | null;
  allowances: SalaryStructureAllowance[];
  deductions: SalaryStructureDeduction[];
  calculated_hourly_rate?: number;
  calculated_overtime_rate?: number;
}

export interface CreateSalaryStructurePayload {
  employee: number;
  basic_salary: number;
  overtime_multiplier?: number;
  overtime_rate?: number | null;
  working_days_per_month?: number;
  hours_per_day?: number;
  bonus_percentage?: number;
  bonus_months?: string;
  effective_start_date?: string;
  effective_end_date?: string | null;
  allowances?: Array<{
    allowance: number;
    is_percentage: boolean;
    value: number;
  }>;
  deductions?: Array<{
    deduction: number;
    is_percentage: boolean;
    value: number;
  }>;
}

export interface UpdateSalaryStructurePayload extends Partial<CreateSalaryStructurePayload> {
  is_active?: boolean;
}

// ============ PAYSLIP TYPES ============
export interface Payslip extends AuditFields {
  id: number;
  employee: number;
  employee_details?: EmployeeDetails;
  period: number;
  period_details?: PayrollPeriod;
  status: "PENDING" | "GENERATED" | "PAID" | "CANCELED";
  basic_salary_snapshot: string;
  total_working_days: number;
  present_days: number;
  unpaid_leave_days: number;
  overtime_hours: number;
  overtime_rate_snapshot: string;
  shortage_hours: number;
  net_worked_hours: number;
  scheduled_hours: number;
  hourly_rate_snapshot: string;
  allowances: Record<string, any>;
  overtime_pay: string;
  bonus: string;
  gross_earnings: string;
  deductions: Record<string, any>;
  unpaid_leave_deduction: string;
  total_deductions: string;
  net_pay: string;
  payment_date?: string | null;
  transaction?: number | null;
  is_pro_rated?: boolean;
  active_days_in_period?: number;
}

export interface PayslipPreview {
  employee: MinimalUser;
  period: PayrollPeriod;
  basicSalary: number;
  allowances: Array<{
    name: string;
    amount: number;
    rule_description: string;
  }>;
  deductions: Array<{
    name: string;
    amount: number;
    rule_description: string;
  }>;
  overtimePay: number;
  bonus: number;
  incomeTax: number;
  unpaidLeaveDeduction: number;
  shortageDeduction: number;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  presentDays: number;
  unpaidLeaveDays: number;
  overtimeHours: number;
  shortageHours: number;
  daysInMonth: number;
  hourlyRate: number;
  overtimeRate: number;
  isProRated: boolean;
  activeDaysInPeriod: number;
}

export interface PayslipListResponse extends PaginatedResponse<Payslip> {
  total_gross?: string;
  total_net?: string;
  total_tax?: string;
}

export interface GeneratePayrollPayload {
  year: number;
  month: number;
  employee_ids: number[];
}

export interface GeneratePayrollResult {
  total: number;
  success_count: number;
  failed_count: number;
  success_rate: number;
  success: Array<{
    employee_id: number;
    employee_name: string;
    payslip_id: number;
    net_pay: number;
  }>;
  failed: Array<{
    employee_id: number;
    employee_name: string;
    error: string;
  }>;
  period?: {
    id: number;
    name: string;
  };
}

export interface MarkAsPaidPayload {
  bank_account_id: number;
  payment_date: string;
}

// ============ TAX REPORT TYPES ============
export interface TaxReport extends AuditFields {
  id: number;
  period: number;
  period_details?: PayrollPeriod;
  generated_by: number;
  generated_by_details?: EmployeeDetails;
  status: "DRAFT" | "GENERATED" | "SUBMITTED" | "APPROVED" | "REJECTED";
  total_taxable_income: string;
  total_tax_deducted: string;
  total_employees: number;
  tax_breakdown: Record<string, any>;
  deduction_breakdown: Record<string, any>;
  file_url?: string;
  file_path?: string;
  submitted_date?: string | null;
  approved_date?: string | null;
  notes?: string;
}

export interface CreateTaxReportPayload {
  period_id: number;
  notes?: string;
}

// ============ SUMMARY TYPES ============
export interface PayrollSummary {
  currentPeriod?: {
    id: number;
    name: string;
    year: number;
    month: number;
  } | null;
  totalEmployees: number;
  pendingPayslips: number;
  paidThisMonth: number;
  totalNetPay: string;
  upcomingPayments: number;
  totalOvertimeHours: string;
  totalShortageHours: string;
}

export interface RecentActivity {
  id: number;
  type:
    | "PAYSLIP_GENERATED"
    | "PAYSLIP_PAID"
    | "PAYSLIP_CANCELED"
    | "STRUCTURE_CREATED"
    | "STRUCTURE_UPDATED";
  description: string;
  employee_name: string;
  employee_id: number;
  amount?: number;
  timestamp: string;
  user: string;
}

export interface RecentActivityResponse {
  recent_payslips: Payslip[];
  structure_changes: SalaryStructure[];
}

// ============ BANK ACCOUNT TYPES ============
export interface BankAccount {
  id: number;
  account_name: string;
  account_number: string;
  bank_name: string;
  bank_details?: {
    id: number;
    name: string;
    code?: string;
  };
  bank?: number;
  branch_name?: string;
  balance: string | number;
  is_default_clearing_account: boolean;
  currency?: string;
}

// ============ OVERTIME CONFIGURATION ============
export interface OvertimeConfiguration {
  working_days_per_month: number;
  hours_per_day: number;
  overtime_multiplier: number;
  overtime_rate: number | null;
  calculated_hourly_rate: number;
  calculated_overtime_rate: number;
  is_auto_calculated: boolean;
}

// ============ VALIDATION CONSTANTS ============
export const MIN_BASIC_SALARY = 0;
export const MAX_BASIC_SALARY = 10000000;
export const MIN_OVERTIME_RATE = 0;
export const MAX_OVERTIME_RATE = 10000;
export const MIN_OVERTIME_MULTIPLIER = 1;
export const MIN_WORKING_DAYS = 1;
export const MAX_WORKING_DAYS = 31;
export const MIN_HOURS_PER_DAY = 1;
export const MAX_HOURS_PER_DAY = 24;
export const MIN_BONUS_PERCENTAGE = 0;
export const MAX_BONUS_PERCENTAGE = 500;

export const VALIDATION_MESSAGES = {
  MIN_SALARY: `Basic salary must be at least ${MIN_BASIC_SALARY}`,
  MAX_SALARY: `Basic salary cannot exceed ${MAX_BASIC_SALARY}`,
  MIN_OVERTIME: `Overtime rate must be at least ${MIN_OVERTIME_RATE}`,
  MAX_OVERTIME: `Overtime rate cannot exceed ${MAX_OVERTIME_RATE}`,
  MIN_MULTIPLIER: `Overtime multiplier must be at least ${MIN_OVERTIME_MULTIPLIER}`,
  MIN_WORKING_DAYS: `Working days per month must be at least ${MIN_WORKING_DAYS}`,
  MAX_WORKING_DAYS: `Working days per month cannot exceed ${MAX_WORKING_DAYS}`,
  MIN_HOURS: `Hours per day must be at least ${MIN_HOURS_PER_DAY}`,
  MAX_HOURS: `Hours per day cannot exceed ${MAX_HOURS_PER_DAY}`,
  MIN_BONUS: `Bonus percentage must be at least ${MIN_BONUS_PERCENTAGE}`,
  MAX_BONUS: `Bonus percentage cannot exceed ${MAX_BONUS_PERCENTAGE}`,
} as const;
