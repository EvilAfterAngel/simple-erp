// app/(protected)/HR/payroll-management/services/api.ts
/**
 * API Service Layer
 * This is a client-side wrapper around server actions for better error handling and caching
 */

import {
  getPayrollPeriods,
  getPayrollPeriod,
  createPayrollPeriod,
  updatePayrollPeriod,
  deletePayrollPeriod,
  lockPayrollPeriod,
  unlockPayrollPeriod,
} from "../actions/payroll-actions";

import {
  getPayslips,
  getPayslipById,
  generatePayroll,
  markPayslipAsPaid,
  cancelPayslip,
  deletePayslip,
} from "../actions/payroll-actions";

import {
  getSalaryStructures,
  getSalaryStructure,
  createSalaryStructure,
  updateSalaryStructure,
  deleteSalaryStructure,
  getEmployeesWithoutStructure,
} from "../actions/payroll-actions";

import {
  getAllowances,
  getAllowance,
  createAllowance,
  updateAllowance,
  deleteAllowance,
} from "../actions/payroll-actions";

import {
  getDeductions,
  getDeduction,
  createDeduction,
  updateDeduction,
  deleteDeduction,
} from "../actions/payroll-actions";

import {
  getPayrollSummary,
  getRecentPayrollActivity,
  getActiveEmployees,
  getActiveEmployeesPaginated,
  getPaymentBankAccounts,
  getEmployeeDetails,
  bulkGeneratePayroll,
  bulkMarkAsPaid,
  bulkDeletePayslips,
} from "../actions/payroll-actions";

import {
  getTaxReports,
  getTaxReportById,
  generateTaxReport,
  createTaxReport,
  updateTaxReport,
  submitTaxReport,
  approveTaxReport,
  rejectTaxReport,
  deleteTaxReport,
  restoreTaxReport,
  downloadTaxReport,
  getTaxReportStatistics,
  getTaxReportAuditLog,
  validateTaxReport,
} from "../actions/tax-report-actions";

// Re-export all actions for easy imports
export {
  // Payroll Periods
  getPayrollPeriods,
  getPayrollPeriod,
  createPayrollPeriod,
  updatePayrollPeriod,
  deletePayrollPeriod,
  lockPayrollPeriod,
  unlockPayrollPeriod,

  // Payslips
  getPayslips,
  getPayslipById,
  generatePayroll,
  markPayslipAsPaid,
  cancelPayslip,
  deletePayslip,

  // Salary Structures
  getSalaryStructures,
  getSalaryStructure,
  createSalaryStructure,
  updateSalaryStructure,
  deleteSalaryStructure,
  getEmployeesWithoutStructure,

  // Allowances
  getAllowances,
  getAllowance,
  createAllowance,
  updateAllowance,
  deleteAllowance,

  // Deductions
  getDeductions,
  getDeduction,
  createDeduction,
  updateDeduction,
  deleteDeduction,

  // Summary & Reports
  getPayrollSummary,
  getRecentPayrollActivity,
  getActiveEmployees,
  getActiveEmployeesPaginated,
  getPaymentBankAccounts,
  getEmployeeDetails,

  // Bulk Operations
  bulkGeneratePayroll,
  bulkMarkAsPaid,
  bulkDeletePayslips,

  // Tax Reports
  getTaxReports,
  getTaxReportById,
  generateTaxReport,
  createTaxReport,
  updateTaxReport,
  submitTaxReport,
  approveTaxReport,
  rejectTaxReport,
  deleteTaxReport,
  restoreTaxReport,
  downloadTaxReport,
  getTaxReportStatistics,
  getTaxReportAuditLog,
  validateTaxReport,
};

// API Service class for client-side usage with built-in error handling
export class PayrollAPI {
  // Helper for error handling
  private static async handleResponse<T>(promise: Promise<T>): Promise<T> {
    try {
      return await promise;
    } catch (error) {
      console.error("API Error:", error);
      throw error;
    }
  }

  // Payroll Periods
  static async getPeriods(params?: URLSearchParams) {
    return this.handleResponse(getPayrollPeriods(params));
  }

  static async getPeriod(id: number) {
    return this.handleResponse(getPayrollPeriod(id));
  }

  static async createPeriod(payload: any) {
    return this.handleResponse(createPayrollPeriod(payload));
  }

  static async updatePeriod(id: number, payload: any) {
    return this.handleResponse(updatePayrollPeriod(id, payload));
  }

  static async deletePeriod(id: number) {
    return this.handleResponse(deletePayrollPeriod(id));
  }

  static async lockPeriod(id: number) {
    return this.handleResponse(lockPayrollPeriod(id));
  }

  static async unlockPeriod(id: number) {
    return this.handleResponse(unlockPayrollPeriod(id));
  }

  // Payslips
  static async getPayslips(params?: any) {
    return this.handleResponse(getPayslips(params));
  }

  static async getPayslip(id: number) {
    return this.handleResponse(getPayslipById(id));
  }

  static async generate(payload: any) {
    return this.handleResponse(generatePayroll(payload));
  }

  static async markAsPaid(id: number, payload: any) {
    return this.handleResponse(markPayslipAsPaid(id, payload));
  }

  static async cancel(id: number) {
    return this.handleResponse(cancelPayslip(id));
  }

  // Salary Structures
  static async getStructures(params?: any) {
    return this.handleResponse(getSalaryStructures(params));
  }

  static async getStructure(id: number) {
    return this.handleResponse(getSalaryStructure(id));
  }

  static async createStructure(payload: any) {
    return this.handleResponse(createSalaryStructure(payload));
  }

  static async updateStructure(id: number, payload: any) {
    return this.handleResponse(updateSalaryStructure(id, payload));
  }

  static async deleteStructure(id: number) {
    return this.handleResponse(deleteSalaryStructure(id));
  }

  static async getEmployeesWithoutStructure() {
    return this.handleResponse(getEmployeesWithoutStructure());
  }

  // Allowances
  static async getAllowances(params?: any) {
    return this.handleResponse(getAllowances(params));
  }

  static async getAllowance(id: number) {
    return this.handleResponse(getAllowance(id));
  }

  static async createAllowance(payload: any) {
    return this.handleResponse(createAllowance(payload));
  }

  static async updateAllowance(id: number, payload: any) {
    return this.handleResponse(updateAllowance(id, payload));
  }

  static async deleteAllowance(id: number) {
    return this.handleResponse(deleteAllowance(id));
  }

  // Deductions
  static async getDeductions(params?: any) {
    return this.handleResponse(getDeductions(params));
  }

  static async getDeduction(id: number) {
    return this.handleResponse(getDeduction(id));
  }

  static async createDeduction(payload: any) {
    return this.handleResponse(createDeduction(payload));
  }

  static async updateDeduction(id: number, payload: any) {
    return this.handleResponse(updateDeduction(id, payload));
  }

  static async deleteDeduction(id: number) {
    return this.handleResponse(deleteDeduction(id));
  }

  // Summary
  static async getSummary(periodId?: number) {
    return this.handleResponse(getPayrollSummary(periodId));
  }

  static async getRecentActivity() {
    return this.handleResponse(getRecentPayrollActivity());
  }

  static async getEmployees(params?: URLSearchParams) {
    return this.handleResponse(getActiveEmployeesPaginated(params));
  }

  static async getPaymentAccounts() {
    return this.handleResponse(getPaymentBankAccounts());
  }

  // Bulk Operations
  static async bulkGenerate(payload: {
    period_id: number;
    employee_ids: number[];
  }) {
    return this.handleResponse(bulkGeneratePayroll(payload));
  }

  static async bulkMarkAsPaid(payload: {
    payslip_ids: number[];
    bank_account_id: number;
    payment_date: string;
  }) {
    return this.handleResponse(bulkMarkAsPaid(payload));
  }

  static async bulkDelete(payload: { payslip_ids: number[] }) {
    return this.handleResponse(bulkDeletePayslips(payload));
  }

  // Tax Reports
  static async getTaxReports(params?: any) {
    return this.handleResponse(getTaxReports(params));
  }

  static async getTaxReport(id: number) {
    return this.handleResponse(getTaxReportById(id));
  }

  static async createTaxReport(payload: any) {
    return this.handleResponse(createTaxReport(payload));
  }

  static async generateTaxReport(payload: any) {
    return this.handleResponse(generateTaxReport(payload));
  }

  static async updateTaxReport(id: number, payload: any) {
    return this.handleResponse(updateTaxReport(id, payload));
  }

  static async submitTaxReport(id: number, payload?: any) {
    return this.handleResponse(submitTaxReport(id, payload));
  }

  static async approveTaxReport(id: number, payload?: any) {
    return this.handleResponse(approveTaxReport(id, payload));
  }

  static async rejectTaxReport(id: number, reason: string) {
    return this.handleResponse(rejectTaxReport(id, reason));
  }

  static async deleteTaxReport(id: number) {
    return this.handleResponse(deleteTaxReport(id));
  }

  static async restoreTaxReport(id: number) {
    return this.handleResponse(restoreTaxReport(id));
  }

  static async downloadTaxReport(
    id: number,
    format: "pdf" | "excel" | "csv" = "pdf",
  ) {
    return this.handleResponse(downloadTaxReport(id, format));
  }

  static async getTaxReportStats(periodId?: number) {
    return this.handleResponse(getTaxReportStatistics(periodId));
  }

  static async getTaxReportAudit(id: number) {
    return this.handleResponse(getTaxReportAuditLog(id));
  }

  static async validateTaxReport(id: number) {
    return this.handleResponse(validateTaxReport(id));
  }
}
