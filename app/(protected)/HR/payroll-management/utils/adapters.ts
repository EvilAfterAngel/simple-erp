// app/(protected)/HR/payroll-management/utils/adapters.ts
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";
import * as T from "@/app/(protected)/HR/payroll-management/types/payroll-types";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * Convert API employee data to EmployeeDetails type
 */
export function adaptEmployee(emp: any): T.EmployeeDetails {
  const getDepartmentName = (department: any): string => {
    if (!department) return "";
    if (typeof department === "string") return department;
    return department.department_name || department.name || "";
  };

  return {
    id: emp.id,
    full_name: emp.full_name || `${emp.first_name} ${emp.last_name}`.trim(),
    emp_id: emp.emp_id || "",
    email: emp.email || "",
    department: getDepartmentName(emp.department),
    designation: emp.designation || "",
    basic_salary: emp.basic_salary?.toString() || "0",
    is_active: emp.is_active ?? true,
    branch: emp.branch,
    created_at: emp.created_at,
    updated_at: emp.updated_at,
  };
}

/**
 * Convert API payroll period to PayrollPeriod type
 */
export function adaptPayrollPeriod(period: any): T.PayrollPeriod {
  const month =
    typeof period.month === "number" ? period.month : parseInt(period.month);
  const year =
    typeof period.year === "number" ? period.year : parseInt(period.year);

  return {
    id: period.id,
    month,
    year,
    month_display: period.month_display || MONTH_NAMES[month - 1],
    name: period.name || `${MONTH_NAMES[month - 1]} ${year}`,
    is_locked: period.is_locked ?? false,
    created_at: period.created_at,
    updated_at: period.updated_at,
    created_by: period.created_by,
    updated_by: period.updated_by,
    is_active: period.is_active ?? true,
  };
}

/**
 * Convert API allowance to Allowance type
 */
export function adaptAllowance(allowance: any): T.Allowance {
  return {
    id: allowance.id,
    name: allowance.name,
    description: allowance.description || "",
    created_at: allowance.created_at,
    updated_at: allowance.updated_at,
    created_by: allowance.created_by,
    updated_by: allowance.updated_by,
    is_active: allowance.is_active ?? true,
  };
}

/**
 * Convert API deduction to Deduction type
 */
export function adaptDeduction(deduction: any): T.Deduction {
  return {
    id: deduction.id,
    name: deduction.name,
    description: deduction.description || "",
    created_at: deduction.created_at,
    updated_at: deduction.updated_at,
    created_by: deduction.created_by,
    updated_by: deduction.updated_by,
    is_active: deduction.is_active ?? true,
  };
}

/**
 * Convert API salary structure to SalaryStructure type
 */
export function adaptSalaryStructure(structure: any): T.SalaryStructure {
  return {
    id: structure.id,
    employee: structure.employee,
    employee_details: structure.employee_details
      ? adaptEmployee(structure.employee_details)
      : undefined,
    basic_salary: structure.basic_salary,
    overtime_multiplier: structure.overtime_multiplier,
    overtime_rate: structure.overtime_rate,
    working_days_per_month: structure.working_days_per_month,
    hours_per_day: structure.hours_per_day,
    bonus_percentage: structure.bonus_percentage,
    bonus_months: structure.bonus_months,
    effective_start_date: structure.effective_start_date,
    effective_end_date: structure.effective_end_date,
    allowances:
      structure.allowances?.map((a: any) => ({
        id: a.id,
        allowance: a.allowance,
        allowance_name: a.allowance_name,
        is_percentage: a.is_percentage,
        value: parseFloat(a.value),
        rule_description: a.rule_description,
      })) || [],
    deductions:
      structure.deductions?.map((d: any) => ({
        id: d.id,
        deduction: d.deduction,
        deduction_name: d.deduction_name,
        is_percentage: d.is_percentage,
        value: parseFloat(d.value),
        rule_description: d.rule_description,
      })) || [],
    created_at: structure.created_at,
    updated_at: structure.updated_at,
    created_by: structure.created_by,
    updated_by: structure.updated_by,
    is_active: structure.is_active ?? true,
  };
}

/**
 * Convert API payslip to Payslip type
 */
export function adaptPayslip(payslip: any): T.Payslip {
  return {
    id: payslip.id,
    employee: payslip.employee,
    employee_details: payslip.employee_details
      ? adaptEmployee(payslip.employee_details)
      : undefined,
    period: payslip.period,
    period_details: payslip.period_details
      ? adaptPayrollPeriod(payslip.period_details)
      : undefined,
    status: payslip.status,
    basic_salary_snapshot: payslip.basic_salary_snapshot,
    total_working_days: payslip.total_working_days,
    present_days: payslip.present_days,
    unpaid_leave_days: payslip.unpaid_leave_days,
    overtime_hours: parseFloat(payslip.overtime_hours) || 0,
    overtime_rate_snapshot: payslip.overtime_rate_snapshot,
    shortage_hours: parseFloat(payslip.shortage_hours) || 0,
    net_worked_hours: parseFloat(payslip.net_worked_hours) || 0,
    scheduled_hours: parseFloat(payslip.scheduled_hours) || 0,
    hourly_rate_snapshot: payslip.hourly_rate_snapshot,
    allowances: payslip.allowances || {},
    overtime_pay: payslip.overtime_pay,
    bonus: payslip.bonus,
    gross_earnings: payslip.gross_earnings,
    deductions: payslip.deductions || {},
    unpaid_leave_deduction: payslip.unpaid_leave_deduction,
    total_deductions: payslip.total_deductions,
    net_pay: payslip.net_pay,
    payment_date: payslip.payment_date,
    transaction: payslip.transaction,
    is_pro_rated: payslip.is_pro_rated,
    active_days_in_period: payslip.active_days_in_period,
    created_at: payslip.created_at,
    updated_at: payslip.updated_at,
    created_by: payslip.created_by,
    updated_by: payslip.updated_by,
    is_active: payslip.is_active ?? true,
  };
}

/**
 * Convert API tax report to TaxReport type
 */
export function adaptTaxReport(report: any): T.TaxReport {
  return {
    id: report.id,
    period: report.period,
    period_details: report.period_details
      ? adaptPayrollPeriod(report.period_details)
      : undefined,
    generated_by: report.generated_by,
    generated_by_details: report.generated_by_details
      ? adaptEmployee(report.generated_by_details)
      : undefined,
    status: report.status,
    total_taxable_income: report.total_taxable_income,
    total_tax_deducted: report.total_tax_deducted,
    total_employees: report.total_employees,
    tax_breakdown: report.tax_breakdown || {},
    deduction_breakdown: report.deduction_breakdown || {},
    file_url: report.file_url,
    file_path: report.file_path,
    submitted_date: report.submitted_date,
    approved_date: report.approved_date,
    notes: report.notes,
    created_at: report.created_at,
    updated_at: report.updated_at,
    created_by: report.created_by,
    updated_by: report.updated_by,
    is_active: report.is_active ?? true,
  };
}

/**
 * Convert employee to MinimalUser type
 * FIXED: Added missing is_active property
 */
export function adaptToMinimalUser(emp: any): MinimalUser {
  return {
    id: emp.id,
    full_name: emp.full_name || `${emp.first_name} ${emp.last_name}`.trim(),
    email: emp.email || "",
    first_name: emp.first_name || "",
    last_name: emp.last_name || "",
    is_active: emp.is_active ?? true, // Added required property
  };
}
