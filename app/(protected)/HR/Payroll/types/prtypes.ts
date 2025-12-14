// C:\Users\ivo_i\Desktop\ERP\frontend\simple-erp\app\(protected)\HR\Payroll\types\prtypes.ts

// ==================== PAGINATION TYPES ====================
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ==================== ENUMS ====================
export enum PayrollMonth {
  JANUARY = 1,
  FEBRUARY = 2,
  MARCH = 3,
  APRIL = 4,
  MAY = 5,
  JUNE = 6,
  JULY = 7,
  AUGUST = 8,
  SEPTEMBER = 9,
  OCTOBER = 10,
  NOVEMBER = 11,
  DECEMBER = 12
}

export enum PayslipStatus {
  PENDING = 'PENDING',
  GENERATED = 'GENERATED',
  PAID = 'PAID',
  CANCELED = 'CANCELED'
}

// ==================== CORE TYPES ====================
export interface User {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  branch?: Branch;
}

export interface Branch {
  id: number;
  name: string;
}

export interface Transaction {
  id: number;
  date: string;
  amount: string;
  transaction_type: 'income' | 'expense';
  notes?: string;
  bank_account?: BankAccount;
}

export interface BankAccount {
  id: number;
  account_name: string;
  account_number: string;
  balance: string;
  is_default_clearing_account: boolean;
}

// ==================== PAYROLL MODELS ====================
export interface PayrollPeriod {
  id: number;
  month: PayrollMonth;
  year: number;
  is_locked: boolean;
}

export interface Allowance {
  id: number;
  name: string;
  description: string;
}

export interface Deduction {
  id: number;
  name: string;
  description: string;
}

export interface SalaryStructure {
  id: number;
  employee: number;
  employee_details?: User;
  overtime_rate: string;
  allowances: SalaryStructureAllowance[];
  deductions: SalaryStructureDeduction[];
}

export interface SalaryStructureAllowance {
  id: number;
  allowance: number;
  allowance_name?: string;
  is_percentage: boolean;
  value: string;
}

export interface SalaryStructureDeduction {
  id: number;
  deduction: number;
  deduction_name?: string;
  is_percentage: boolean;
  value: string;
}

export interface Payslip {
  id: number;
  employee: User;
  period: PayrollPeriod;
  status: PayslipStatus;
  
  basic_salary_snapshot: string;
  total_working_days: number;
  present_days: number;
  unpaid_leave_days: number;
  overtime_hours: string;
  overtime_rate_snapshot: string;
  
  allowances: Record<string, string>;
  overtime_pay: string;
  bonus: string;
  gross_earnings: string;
  
  deductions: Record<string, string>;
  unpaid_leave_deduction: string;
  total_deductions: string;
  
  net_pay: string;
  
  payment_date?: string | null;
  transaction?: number | null;
}

// ==================== REQUEST/RESPONSE TYPES ====================
export interface GeneratePayrollRequest {
  year: number;
  month: number;
  employee_ids: number[];
}

export interface GeneratePayrollResponse {
  success: Array<{
    employee_id: number;
    employee_name: string;
    payslip_id: number;
    net_pay: string;
  }>;
  failed: Array<{
    employee_id: number;
    employee_name: string;
    error: string;
  }>;
}

export interface PayslipPaymentRequest {
  bank_account_id: number;
  payment_date: string;
}

export interface TaxLiabilityBreakdown {
  gross_sales: string;
  vat_collected: string;
  tax_collected: string;
}

export interface PurchaseTaxBreakdown {
  gross_purchases: string;
  vat_paid: string;
  tax_paid: string;
}

export interface TaxLiabilitySummary {
  total_output_tax: string;
  total_input_tax: string;
  net_tax_liability: string;
  is_refundable: boolean;
}

export interface TaxLiabilityReport {
  start_date: string;
  end_date: string;
  tax_summary: TaxLiabilitySummary;
  sales_breakdown: TaxLiabilityBreakdown;
  purchase_breakdown: PurchaseTaxBreakdown;
}

// ==================== FORM TYPES ====================
export interface SalaryStructureFormData {
  employee: number;
  basic_salary: number;
  overtime_rate: number;
  bonus_percentage: number;
  allowances: Array<{
    allowance: number;
    is_percentage: boolean;
    value: number;
  }>;
  deductions: Array<{
    deduction: number;
    is_percentage: boolean;
    value: number;
  }>;
}

export interface PayrollPeriodFormData {
  month: PayrollMonth;
  year: number;
  is_locked: boolean;
}

export interface AllowanceFormData {
  name: string;
  description: string;
}

export interface DeductionFormData {
  name: string;
  description: string;
}

// ==================== FILTER TYPES ====================
export interface PayslipFilter extends Record<string, string | number | boolean | undefined | null> {
  period?: number;
  employee?: number;
  status?: PayslipStatus;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: string;
}

export interface BaseFilter extends Record<string, string | number | boolean | undefined | null> {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: string;
}

// ==================== CALCULATION TYPES ====================
export interface PayrollCalculation {
  basic_salary: number;
  total_allowances: number;
  overtime_pay: number;
  bonus: number;
  gross_earnings: number;
  
  unpaid_leave_deduction: number;
  structural_deductions: number;
  income_tax: number;
  total_deductions: number;
  
  net_pay: number;
  
  allowances_breakdown: Record<string, number>;
  deductions_breakdown: Record<string, number>;
}

export interface MonthlyAttendanceSummary {
  total_working_days: number;
  present_days: number;
  unpaid_leave_days: number;
  overtime_hours: number;
}

// ==================== API RESPONSE TYPES ====================
export interface ApiListResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiErrorResponse {
  error?: string;
  errors?: Record<string, string[]>;
  detail?: string;
}

// ==================== UTILITY TYPES ====================
export type MonthName = 
  | 'January' | 'February' | 'March' | 'April'
  | 'May' | 'June' | 'July' | 'August'
  | 'September' | 'October' | 'November' | 'December';

export const MonthNames: Record<PayrollMonth, MonthName> = {
  [PayrollMonth.JANUARY]: 'January',
  [PayrollMonth.FEBRUARY]: 'February',
  [PayrollMonth.MARCH]: 'March',
  [PayrollMonth.APRIL]: 'April',
  [PayrollMonth.MAY]: 'May',
  [PayrollMonth.JUNE]: 'June',
  [PayrollMonth.JULY]: 'July',
  [PayrollMonth.AUGUST]: 'August',
  [PayrollMonth.SEPTEMBER]: 'September',
  [PayrollMonth.OCTOBER]: 'October',
  [PayrollMonth.NOVEMBER]: 'November',
  [PayrollMonth.DECEMBER]: 'December',
};

// ==================== PAYSLIP REPORT TYPES ====================
export interface PayslipReport {
  id: number;
  employee_name: string;
  period: string;
  basic_salary: number;
  allowances_total: number;
  overtime_pay: number;
  bonus: number;
  gross_earnings: number;
  deductions_total: number;
  net_pay: number;
  status: PayslipStatus;
  payment_date?: string;
}

export interface PayrollSummaryReport {
  period: string;
  total_employees: number;
  total_gross_salary: number;
  total_deductions: number;
  total_net_pay: number;
  total_tax: number;
  payslips: PayslipReport[];
}

// ==================== TAX CALCULATION TYPES ====================
export interface BangladeshTaxSlab {
  min: number;
  max?: number;
  rate: number;
}

export interface AnnualTaxCalculation {
  annual_income: number;
  tax_amount: number;
  monthly_tax: number;
  tax_slabs: BangladeshTaxSlab[];
}