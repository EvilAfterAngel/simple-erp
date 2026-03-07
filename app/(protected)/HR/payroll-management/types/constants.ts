// FILE: app\(protected)\HR\payroll-management\types\constants.ts

// Month names for display
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
] as const;

// Payroll status colors for UI
export const PAYSLIP_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  GENERATED: 'bg-blue-100 text-blue-800',
  PAID: 'bg-green-100 text-green-800',
  CANCELED: 'bg-red-100 text-red-800',
} as const;

// Bangladeshi tax slabs (FY 2024-2025)
export const TAX_SLABS = [
  { min: 0, max: 350000, rate: 0, label: 'Tax Free' },
  { min: 350000, max: 450000, rate: 0.05, label: '5%' },
  { min: 450000, max: 750000, rate: 0.10, label: '10%' },
  { min: 750000, max: 1150000, rate: 0.15, label: '15%' },
  { min: 1150000, max: 1650000, rate: 0.20, label: '20%' },
  { min: 1650000, rate: 0.25, label: '25%' },
] as const;

// Festival bonus months
export const BONUS_MONTHS = [6, 10] as const; // June and October

// Default values
export const DEFAULT_OVERTIME_RATE = 0;
export const DEFAULT_BONUS_PERCENTAGE = 100;
export const MINIMUM_WAGE = 17000; // Example minimum wage in Bangladesh

// Route paths for navigation
export const PAYROLL_ROUTES = {
  DASHBOARD: '/HR/payroll-management',
  PERIODS: '/HR/payroll-management/periods',
  ALLOWANCES: '/HR/payroll-management/allowances',
  DEDUCTIONS: '/HR/payroll-management/deductions',
  SALARY_STRUCTURES: '/HR/payroll-management/salary-structures',
  PAYSLIPS: '/HR/payroll-management/payslips',
  REPORTS: '/HR/payroll-management/reports',
} as const;

// Validation constants
export const VALIDATION = {
  MIN_BASIC_SALARY: 17000,
  MAX_BASIC_SALARY: 10000000,
  MIN_OVERTIME_RATE: 0,
  MAX_OVERTIME_RATE: 10000,
  MIN_BONUS_PERCENTAGE: 0,
  MAX_BONUS_PERCENTAGE: 200,
} as const;