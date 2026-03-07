// app\(protected)\HR\payroll-management\types\payroll-types.ts

export interface BankDetails {
    id: number;
    name: string; // The bank name
}

export interface Department {
  id: number;
  department_name: string;
  created_by?: number | null;
  department_created_at?: string;
  department_updated_at?: string;
  created_by_email?: string | null;
  is_active: boolean;
  is_core_department: boolean;
  warnings?: string;
}

export interface Branch {
  id: number;
  name: string;
  code: string;
  address: string;
  phone_number: string;
  warehouse: number;
  warehouse_name: string;
  is_active: boolean;
  created_by: number;
  created_by_email: string;
  branch_created_at: string;
  branch_updated_at: string;
}

export interface Employee {
    id: number;
    full_name: string;
    emp_id: string;
    email?: string;
    department?: Department | string | null;
    designation?: string;
    is_active?: boolean;
    branch?: Branch | string | null;
    basic_salary?: string;
    created_at?: string;
    updated_at?: string;
}

export interface PayrollPeriod {
    id: number;
    month: number;
    year: number;
    is_locked: boolean;
    created_at?: string;
    updated_at?: string;
    month_display?: string;
    name?: string;
}

export interface Allowance {
    id: number;
    name: string;
    description: string;
    created_at?: string;
    updated_at?: string;
}

export interface Deduction {
    id: number;
    name: string;
    description: string;
    created_at?: string;
    updated_at?: string;
}

export interface SalaryStructureAllowance {
    id: number;
    allowance_name: string;
    allowance_id: number;
    allowance?: Allowance;
    is_percentage: boolean;
    value: string;
    created_at?: string;
    updated_at?: string;
}

export interface SalaryStructureDeduction {
    id: number;
    deduction_name: string;
    deduction_id: number;
    deduction?: Deduction;
    is_percentage: boolean;
    value: string;
    created_at?: string;
    updated_at?: string;
}

export interface SalaryStructure {
    id: number;
    basic_salary: string;
    overtime_rate: string;
    overtime_multiplier: string;
    working_days_per_month: number;
    hours_per_day: string;
    bonus_percentage?: string;
    bonus_months?: string;
    employee_details: Employee;
    employee?: number;
    allowances: SalaryStructureAllowance[];
    deductions: SalaryStructureDeduction[];
    created_at?: string;
    updated_at?: string;
    effective_start_date?: string;
    effective_end_date?: string | null;
    
    // Calculated fields (read-only)
    calculated_hourly_rate?: string;
    calculated_overtime_rate?: string;
}
export type PayslipStatus = 'GENERATED' | 'PAID' | 'CANCELED' | 'PENDING';

export interface Payslip {
    id: number;
    employee: Employee;
    period: PayrollPeriod;
    gross_earnings: string; 
    total_allowances: string; 
    total_deductions: string;
    net_pay: string;
    status: PayslipStatus;
    basic_salary_snapshot?: string;
    payment_date?: string | null;
    transaction?: any;
    created_at?: string;
    updated_at?: string;
    overtime_pay?: string;
    bonus?: string;
    unpaid_leave_deduction?: string;
    allowances?: Record<string, any>; 
    deductions?: Record<string, any>;
    total_working_days?: number;
    present_days?: number;
    unpaid_leave_days?: number;
    overtime_hours?: string;
    shortage_hours?: string;
    overtime_rate_snapshot?: string;
    overtime_multiplier?: string;
    net_worked_hours?: string;
    scheduled_hours?: string;
    hourly_rate_snapshot?: string;
}

export interface CreateAllowancePayload {
    name: string;
    description: string;
}

export interface UpdateAllowancePayload extends Partial<CreateAllowancePayload> {}

export interface CreateDeductionPayload {
    name: string;
    description: string;
}

export interface UpdateDeductionPayload extends Partial<CreateDeductionPayload> {}

export interface CreateSalaryStructurePayload {
    employee: number;
    basic_salary: string;
    overtime_rate?: string | null;
    overtime_multiplier: string;
    working_days_per_month: number;
    hours_per_day: string;
    bonus_percentage: string; 
    bonus_months: string;    
    allowances: Array<{
        allowance: number;
        is_percentage: boolean;
        value: string;
    }>;
    deductions: Array<{
        deduction: number;
        is_percentage: boolean;
        value: string;
    }>;
    effective_start_date?: string;
    effective_end_date?: string | null;
}

export interface UpdateSalaryStructurePayload extends Partial<CreateSalaryStructurePayload> {}

export interface CreatePayrollPeriodPayload {
    month: number;
    year: number;
    is_locked?: boolean;
}

export interface UpdatePayrollPeriodPayload extends Partial<CreatePayrollPeriodPayload> {}

export interface GeneratePayrollPayload {
    year: number;
    month: number;
    employee_ids: number[];
}

export interface MarkAsPaidPayload {
    bank_account_id: number;
    payment_date: string;
}

export interface CancelPayslipPayload {
    reason?: string;
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface PayrollSummary {
    currentPeriod: string | null;
    totalEmployees: number;
    pendingPayslips: number;
    paidThisMonth: number;
    totalNetPay: string;
    upcomingPayments: number;
}

export interface RecentActivityResponse {
    recent_payslips: Payslip[];
    structure_changes: SalaryStructure[];
}

export interface GeneratePayrollResult {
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

export type AllowanceListResponse = PaginatedResponse<Allowance>;
export type DeductionListResponse = PaginatedResponse<Deduction>;
export type SalaryStructureListResponse = PaginatedResponse<SalaryStructure>;
export type PayslipListResponse = PaginatedResponse<Payslip>;
export type EmployeesWithoutStructureResponse = Employee[];
export type PayslipPaymentPayload = MarkAsPaidPayload;

export interface FilterParams {
    page?: number;
    page_size?: number;
    search?: string;
    ordering?: string;
    period?: number;
    employee?: number;
    status?: string;
}

export interface BankAccount {
    id: number;
    bank_details: BankDetails;
    bank: number;
    account_name: string;
    account_number: string;
    balance: string;
    bank_name?: string;
    currency?: string;
    is_default_clearing_account: boolean;
    branch?: any;
    created_at?: string;
    updated_at?: string;
}

export type BankAccountListResponse = PaginatedResponse<BankAccount>;

export interface MinimalUser {
    id: number;
    emp_id: string;
    email: string;
    full_name: string;
    is_active?: boolean;
    basic_salary?: string;
}

export interface TableColumn<T> {
    key: keyof T | string;
    header: string;
    cell?: (item: T) => React.ReactNode;
    sortable?: boolean;
    className?: string;
}

export interface DropdownOption {
    value: string | number;
    label: string;
}

export interface ApiResponse<T> {
    data: T;
    message?: string;
    status: number;
}

export interface ApiError {
    error: string;
    detail?: string;
    status: number;
}

export const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
] as const;

export const PAYSLIP_STATUS_OPTIONS = [
    { value: 'PENDING', label: 'Pending', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'GENERATED', label: 'Generated', color: 'bg-blue-100 text-blue-800' },
    { value: 'PAID', label: 'Paid', color: 'bg-green-100 text-green-800' },
    { value: 'CANCELED', label: 'Canceled', color: 'bg-red-100 text-red-800' },
] as const;

export const PAYSLIP_STATUS_COLORS: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    GENERATED: 'bg-blue-100 text-blue-800 border-blue-200',
    PAID: 'bg-green-100 text-green-800 border-green-200',
    CANCELLED: 'bg-red-100 text-red-800 border-red-200',
    CANCELED: 'bg-red-100 text-red-800 border-red-200',
};

export const PAYSLIP_STATUS_ICONS: Record<string, string> = {
    PENDING: '⏳',
    GENERATED: '📄',
    PAID: '✅',
    CANCELED: '❌',
};

export const MIN_BASIC_SALARY = 0;
export const MAX_BASIC_SALARY = 99999999.99;
export const MIN_OVERTIME_RATE = 0;
export const MAX_OVERTIME_RATE = 999999.99;
export const MIN_BONUS_PERCENTAGE = 0;
export const MAX_BONUS_PERCENTAGE = 1000;
export const MIN_WORKING_DAYS = 1;
export const MAX_WORKING_DAYS = 31;
export const MIN_HOURS_PER_DAY = 1;
export const MAX_HOURS_PER_DAY = 24;
export const MIN_OVERTIME_MULTIPLIER = 1;
export const MAX_OVERTIME_MULTIPLIER = 10;

export const VALIDATION_MESSAGES = {
    REQUIRED: 'This field is required',
    INVALID_NUMBER: 'Please enter a valid number',
    MIN_SALARY: `Basic salary must be at least ${MIN_BASIC_SALARY}`,
    MAX_SALARY: `Basic salary cannot exceed ${MAX_BASIC_SALARY}`,
    MIN_OVERTIME: `Overtime rate must be at least ${MIN_OVERTIME_RATE}`,
    MAX_OVERTIME: `Overtime rate cannot exceed ${MAX_OVERTIME_RATE}`,
    MIN_BONUS: `Bonus percentage must be at least ${MIN_BONUS_PERCENTAGE}`,
    MAX_BONUS: `Bonus percentage cannot exceed ${MAX_BONUS_PERCENTAGE}`,
    MIN_WORKING_DAYS: `Working days must be between ${MIN_WORKING_DAYS} and ${MAX_WORKING_DAYS}`,
    MAX_WORKING_DAYS: `Working days must be between ${MIN_WORKING_DAYS} and ${MAX_WORKING_DAYS}`,
    MIN_HOURS: `Hours per day must be between ${MIN_HOURS_PER_DAY} and ${MAX_HOURS_PER_DAY}`,
    MAX_HOURS: `Hours per day must be between ${MIN_HOURS_PER_DAY} and ${MAX_HOURS_PER_DAY}`,
    MIN_MULTIPLIER: `Overtime multiplier must be at least ${MIN_OVERTIME_MULTIPLIER}`,
    ALLOWANCE_REQUIRED: 'At least one allowance is required',
    DEDUCTION_REQUIRED: 'At least one deduction is required',
};

// --- Financial Breakdown Types ---

export interface PayslipComponent {
    name: string;
    amount: number;
    rule_value?: string;
    is_percentage?: boolean;
    rule_description?: string;
}

export interface PayslipPreview {
    employee: MinimalUser;
    period: PayrollPeriod;
    
    basicSalary: number;
    
    allowances: PayslipComponent[];
    deductions: PayslipComponent[];
    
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
}

// --- Overtime Configuration Types ---

export interface OvertimeConfiguration {
    working_days_per_month: number;
    hours_per_day: number;
    overtime_multiplier: number;
    overtime_rate?: number | null;
    calculated_hourly_rate: number;
    calculated_overtime_rate: number;
    is_auto_calculated: boolean;
}

// --- Salary Calculation Types ---

export interface SalaryBreakdown {
    basic: number;
    allowances: number;
    deductions: number;
    overtime: number;
    bonus: number;
    shortage: number;
    unpaidLeave: number;
    incomeTax: number;
    gross: number;
    net: number;
}

// --- Attendance Integration Types ---

export interface AttendanceSummary {
    total_scheduled_hours: number;
    total_net_worked_hours: number;
    total_shortage_hours: number;
    total_overtime_hours: number;
    total_days: number;
    present_days: number;
    absent_days: number;
    attendance_records: AttendanceRecord[];
}

export interface AttendanceRecord {
    date: string;
    status: string;
    scheduled_hours: number;
    net_worked_hours: number;
    shortage_hours: number;
    overtime_hours: number;
    total_hours: number;
    break_hours: number;
    first_clock_in?: string;
    last_clock_out?: string;
}

// --- Form Validation Types ---

export interface SalaryStructureFormData {
    employee: string;
    basic_salary: string;
    working_days_per_month: string;
    hours_per_day: string;
    overtime_multiplier: string;
    overtime_rate?: string;
    bonus_percentage: string;
    bonus_months?: string;
    allowances: Array<{
        allowance: string;
        is_percentage: boolean;
        value: string;
    }>;
    deductions: Array<{
        deduction: string;
        is_percentage: boolean;
        value: string;
    }>;
}

// --- Response Types for Frontend Display ---

export interface CalculatedRates {
    hourlyRate: string;
    overtimeRate: string;
    isAutoCalculated: boolean;
}

export interface SalarySummary {
    basicSalary: number;
    totalAllowances: number;
    totalDeductions: number;
    grossSalary: number;
    netSalary: number;
    hourlyRate: number;
    overtimeRate: number;
}

// --- Employee Summary for Payroll Generation ---

export interface EmployeePayrollSummary {
    employee_id: number;
    emp_id: string;
    full_name: string;
    email: string;
    branch_name?: string;
    total_hours: number;
    overtime_hours: number;
    present_days: number;
    absent_days: number;
    late_days: number;
    leave_days: number;
    shortage_hours: number;
}

// --- Payroll Report Types ---

export interface PayrollReport {
    period: PayrollPeriod;
    total_employees: number;
    total_gross: number;
    total_deductions: number;
    total_net: number;
    payslips: Payslip[];
}

// --- Dashboard Statistics Types ---

export interface PayrollDashboardStats {
    total_employees: number;
    pending_payslips: number;
    paid_this_month: number;
    total_net_pay_month: number;
    upcoming_payments: number;
    total_allowances_month: number;
    total_deductions_month: number;
    total_overtime_pay_month: number;
    recent_payslips: Payslip[];
    recent_structure_changes: SalaryStructure[];
}

export interface PayPayslipPayload {
    bank_account_id: number;
    payment_date: string;
}

export interface TaxReport {
  id: number;
  period: PayrollPeriod;
  generated_by: {
    id: number;
    full_name: string;
    email: string;
  };
  status: 'DRAFT' | 'GENERATED' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  total_taxable_income: string;
  total_tax_deducted: string;
  total_employees: number;
  notes?: string;
  created_at: string;
  submitted_date?: string;
  approved_date?: string;
  file_url?: string;
  tax_breakdown: {
    basic_salary: string;
    allowances: string;
    overtime: string;
    bonus: string;
    other_income: string;
  };
  deduction_breakdown: {
    income_tax: string;
    provident_fund: string;
    other_deductions: string;
  };
}

export interface TaxSummary {
  period: string;
  total_tax_collected: number;
  total_employees: number;
  average_tax_per_employee: number;
  tax_slabs_used: string[];
}

// Tax Slabs (add to constants)
export const TAX_SLABS = [
  { min: 0, max: 350000, rate: 0, label: 'Tax Free' },
  { min: 350000, max: 450000, rate: 0.05, label: '5%' },
  { min: 450000, max: 750000, rate: 0.10, label: '10%' },
  { min: 750000, max: 1150000, rate: 0.15, label: '15%' },
  { min: 1150000, max: 1650000, rate: 0.20, label: '20%' },
  { min: 1650000, rate: 0.25, label: '25%' },
] as const;

export const adaptEmployeeData = (employee: any): Employee => {
  return {
    id: employee.id,
    emp_id: employee.emp_id || '',
    email: employee.email || '',
    full_name: employee.full_name || `${employee.first_name} ${employee.last_name}`,
    is_active: employee.is_active,
    basic_salary: employee.basic_salary || 0,
    department: typeof employee.department === 'object' 
      ? employee.department?.department_name || ''
      : employee.department || '',
    branch: typeof employee.branch === 'object'
      ? employee.branch?.name || ''
      : employee.branch || '',
    // Add other fields as needed
  };
};

export interface BulkOperationState {
  operationType: 'generate' | 'pay' | 'delete' | 'report';
  selectedPeriodId: number | null;
  selectedEmployeeIds: number[];
  selectedPayslipIds: number[];
  bankAccountId: number | null;
  paymentDate: string;
  isLoading: boolean;
  error: string | null;
  successMessage: string | null;
}

export interface BulkOperationResult {
  success: Array<{
    id: number;
    name: string;
    amount?: string;
  }>;
  failed: Array<{
    id: number;
    name: string;
    error: string;
  }>;
}