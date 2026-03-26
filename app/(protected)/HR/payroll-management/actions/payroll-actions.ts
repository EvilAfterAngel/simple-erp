// app\(protected)\HR\payroll-management\actions\payroll-actions.ts
"use server";
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";
// FIXED: Correct path to payroll-types
import * as T from "@/app/(protected)/HR/payroll-management/types/payroll-types";
import { adaptEmployee, adaptPayrollPeriod } from "../utils/adapters";
import { apiFetch } from "./server-fetch";
import { getBankAccounts } from "@/app/(protected)/Accounts/actions/account-actions";
import { BankAccount as FinancialBankAccount } from "@/app/(protected)/Accounts/types/account-types";


// Helper for month names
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

// Helper function to convert employee data to EmployeeDetails
const convertToEmployeeDetails = (emp: any): T.EmployeeDetails => {
  const getDepartmentName = (department: any): string => {
    if (!department) return "";
    if (typeof department === "string") return department;
    return department.department_name || "";
  };

  return {
    id: emp.id,
    full_name: emp.full_name || `${emp.first_name} ${emp.last_name}`,
    emp_id: emp.emp_id || "",
    email: emp.email || "",
    department: getDepartmentName(emp.department),
    designation: emp.designation || "",
    basic_salary: emp.basic_salary?.toString() || "0",
    is_active: emp.is_active,
    branch: emp.branch,
    created_at: emp.created_at,
    updated_at: emp.updated_at,
  };
};

// --- Standardized Filtering Helper ---
const createQueryString = (
  params?: T.FilterParams | URLSearchParams | Record<string, string>,
): string => {
  if (!params) return "";

  let searchParams: URLSearchParams;

  if (params instanceof URLSearchParams) {
    searchParams = params;
  } else {
    // This handles plain objects { page: 1, search: 'test' }
    searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, value.toString());
      }
    });
  }

  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
};

// --- Payroll Period Actions ---
export async function getPayrollPeriods(
  params?: URLSearchParams,
): Promise<T.PaginatedResponse<T.PayrollPeriod>> {
  try {
    const queryString = params ? `?${params.toString()}` : "";
    const response = await apiFetch(`/payroll/periods/${queryString}`);
    const data = await response.json();

    // Adapt the data
    if (data.results) {
      data.results = data.results.map(adaptPayrollPeriod);
    }

    return data;
  } catch (error) {
    console.error("Error fetching payroll periods:", error);
    throw error;
  }
}

export async function getPayrollPeriod(id: number): Promise<T.PayrollPeriod> {
  try {
    const response = await apiFetch(`/payroll/periods/${id}/`);
    const period = await response.json();

    return {
      ...period,
      month_display: period.month_display || MONTH_NAMES[period.month - 1],
      name: period.name || `${MONTH_NAMES[period.month - 1]} ${period.year}`,
      created_by: period.created_by,
      updated_by: period.updated_by,
    };
  } catch (error) {
    console.error("Error fetching payroll period:", error);
    throw error;
  }
}

export async function createPayrollPeriod(
  payload: T.CreatePayrollPeriodPayload,
): Promise<T.PayrollPeriod> {
  try {
    const response = await apiFetch("/payroll/periods/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error creating payroll period:", error);
    throw error;
  }
}

export async function updatePayrollPeriod(
  id: number,
  payload: T.UpdatePayrollPeriodPayload,
): Promise<T.PayrollPeriod> {
  try {
    const response = await apiFetch(`/payroll/periods/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error updating payroll period:", error);
    throw error;
  }
}

export async function deletePayrollPeriod(id: number): Promise<void> {
  try {
    await apiFetch(`/payroll/periods/${id}/`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Error deleting payroll period:", error);
    throw error;
  }
}

export async function lockPayrollPeriod(id: number): Promise<T.PayrollPeriod> {
  return updatePayrollPeriod(id, { is_locked: true });
}

export async function unlockPayrollPeriod(
  id: number,
): Promise<T.PayrollPeriod> {
  return updatePayrollPeriod(id, { is_locked: false });
}

// --- Payslip Actions ---
export async function getPayslips(
  params?: T.FilterParams | URLSearchParams,
): Promise<T.PayslipListResponse> {
  try {
    const queryString = createQueryString(params);
    const response = await apiFetch(`/payroll/payslips/${queryString}`);
    const data = await response.json();

    // Ensure audit fields are included
    if (data.results) {
      data.results = data.results.map((payslip: any) => ({
        ...payslip,
        created_by: payslip.created_by,
        updated_by: payslip.updated_by,
      }));
    }

    return data;
  } catch (error) {
    console.error("Error fetching payslips:", error);
    throw error;
  }
}

export async function getPayslipById(id: number): Promise<T.Payslip> {
  try {
    const response = await apiFetch(`/payroll/payslips/${id}/`);
    const payslip = await response.json();

    return {
      ...payslip,
      created_by: payslip.created_by,
      updated_by: payslip.updated_by,
    };
  } catch (error) {
    console.error("Error fetching payslip:", error);
    throw error;
  }
}

export async function generatePayroll(
  payload: T.GeneratePayrollPayload,
): Promise<T.GeneratePayrollResult> {
  try {
    const response = await apiFetch("/payroll/payslips/generate-payroll/", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return await response.json();
  } catch (error) {
    console.error("Error generating payroll:", error);
    throw error;
  }
}

export async function markPayslipAsPaid(
  payslipId: number,
  payload: T.MarkAsPaidPayload,
): Promise<T.Payslip> {
  try {
    const response = await apiFetch(
      `/payroll/payslips/${payslipId}/mark-as-paid/`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
    return await response.json();
  } catch (error) {
    console.error("Error marking payslip as paid:", error);
    throw error;
  }
}

export async function cancelPayslip(payslipId: number): Promise<T.Payslip> {
  try {
    const response = await apiFetch(`/payroll/payslips/${payslipId}/cancel/`, {
      method: "POST",
    });
    return await response.json();
  } catch (error) {
    console.error("Error cancelling payslip:", error);
    throw error;
  }
}

export async function deletePayslip(id: number): Promise<void> {
  try {
    await apiFetch(`/payroll/payslips/${id}/`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Error deleting payslip:", error);
    throw error;
  }
}

// --- Salary Structure Actions ---
export async function getSalaryStructures(
  params?: any,
): Promise<T.PaginatedResponse<T.SalaryStructure>> {
  const queryString = createQueryString(params);
  const response = await apiFetch(`/payroll/salary-structures/${queryString}`);
  const data = await response.json();

  // Ensure audit fields are included
  if (data.results) {
    data.results = data.results.map((structure: any) => ({
      ...structure,
      created_by: structure.created_by,
      updated_by: structure.updated_by,
      is_active: structure.is_active,
    }));
  }

  return data;
}

export async function getSalaryStructure(
  id: number,
): Promise<T.SalaryStructure> {
  try {
    const response = await apiFetch(`/payroll/salary-structures/${id}/`);
    const structure = await response.json();

    return {
      ...structure,
      created_by: structure.created_by,
      updated_by: structure.updated_by,
      is_active: structure.is_active,
    };
  } catch (error) {
    console.error("Error fetching salary structure:", error);
    throw error;
  }
}

export async function createSalaryStructure(
  payload: any,
): Promise<T.SalaryStructure> {
  try {
    const response = await apiFetch("/payroll/salary-structures/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error creating salary structure:", error);
    throw error;
  }
}

export async function updateSalaryStructure(
  id: number,
  payload: any,
): Promise<T.SalaryStructure> {
  try {
    const response = await apiFetch(`/payroll/salary-structures/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error updating salary structure:", error);
    throw error;
  }
}

export async function deleteSalaryStructure(id: number): Promise<void> {
  try {
    await apiFetch(`/payroll/salary-structures/${id}/`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Error deleting salary structure:", error);
    throw error;
  }
}

export async function getEmployeesWithoutStructure(): Promise<
  T.PaginatedResponse<MinimalUser>
> {
  try {
    const response = await apiFetch(
      "/payroll/salary-structures/employees-without-structure/",
    );
    return await response.json();
  } catch (error) {
    console.error("Error fetching employees without structure:", error);
    return { count: 0, results: [], next: null, previous: null };
  }
}

export async function getAllowances(
  params?: T.FilterParams | URLSearchParams,
): Promise<T.PaginatedResponse<T.Allowance>> {
  try {
    const queryString = createQueryString(params);
    const response = await apiFetch(`/payroll/allowances/${queryString}`);
    const data = await response.json();

    // Ensure audit fields are included
    if (data.results) {
      data.results = data.results.map((allowance: any) => ({
        ...allowance,
        created_by: allowance.created_by,
        updated_by: allowance.updated_by,
        is_active: allowance.is_active,
      }));
    }

    return data;
  } catch (error) {
    console.error("Error fetching allowances:", error);
    throw error;
  }
}

export async function getAllowance(id: number): Promise<T.Allowance> {
  try {
    const response = await apiFetch(`/payroll/allowances/${id}/`);
    const allowance = await response.json();

    return {
      ...allowance,
      created_by: allowance.created_by,
      updated_by: allowance.updated_by,
      is_active: allowance.is_active,
    };
  } catch (error) {
    console.error("Error fetching allowance:", error);
    throw error;
  }
}

export async function createAllowance(payload: any): Promise<T.Allowance> {
  try {
    const response = await apiFetch("/payroll/allowances/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error creating allowance:", error);
    throw error;
  }
}

export async function updateAllowance(
  id: number,
  payload: any,
): Promise<T.Allowance> {
  try {
    const response = await apiFetch(`/payroll/allowances/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error updating allowance:", error);
    throw error;
  }
}

export async function deleteAllowance(id: number): Promise<void> {
  try {
    await apiFetch(`/payroll/allowances/${id}/`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Error deleting allowance:", error);
    throw error;
  }
}

export async function getDeductions(
  params?: T.FilterParams | URLSearchParams,
): Promise<T.PaginatedResponse<T.Deduction>> {
  try {
    const queryString = createQueryString(params);
    const response = await apiFetch(`/payroll/deductions/${queryString}`);
    const data = await response.json();

    // Ensure audit fields are included
    if (data.results) {
      data.results = data.results.map((deduction: any) => ({
        ...deduction,
        created_by: deduction.created_by,
        updated_by: deduction.updated_by,
        is_active: deduction.is_active,
      }));
    }

    return data;
  } catch (error) {
    console.error("Error fetching deductions:", error);
    throw error;
  }
}

export async function getDeduction(id: number): Promise<T.Deduction> {
  try {
    const response = await apiFetch(`/payroll/deductions/${id}/`);
    const deduction = await response.json();

    return {
      ...deduction,
      created_by: deduction.created_by,
      updated_by: deduction.updated_by,
      is_active: deduction.is_active,
    };
  } catch (error) {
    console.error("Error fetching deduction:", error);
    throw error;
  }
}

export async function createDeduction(payload: any): Promise<T.Deduction> {
  try {
    const response = await apiFetch("/payroll/deductions/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error creating deduction:", error);
    throw error;
  }
}

export async function updateDeduction(
  id: number,
  payload: any,
): Promise<T.Deduction> {
  try {
    const response = await apiFetch(`/payroll/deductions/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error updating deduction:", error);
    throw error;
  }
}

export async function deleteDeduction(id: number): Promise<void> {
  try {
    await apiFetch(`/payroll/deductions/${id}/`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Error deleting deduction:", error);
    throw error;
  }
}

export async function getPayrollSummary(
  periodId?: number,
): Promise<T.PayrollSummary> {
  try {
    const url = periodId
      ? `payroll/payslips/summary/?period=${periodId}`
      : "payroll/payslips/summary/";
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error("Error fetching payroll summary:", error);
    throw error;
  }
}

export async function getRecentPayrollActivity(): Promise<T.RecentActivityResponse> {
  try {
    const response = await apiFetch("payroll/payslips/recent_activity/");
    return await response.json();
  } catch (error) {
    console.error("Error fetching recent activity:", error);
    throw error;
  }
}

// ========== NEW PAGINATED VERSION ==========
/**
 * Fetches active employees with pagination support.
 * This is the recommended function to use for infinite scroll.
 */
export async function getActiveEmployeesPaginated(
  params?: URLSearchParams,
): Promise<{
  results: T.EmployeeDetails[];
  count: number;
  next: string | null;
}> {
  try {
    // Build the query string properly
    let endpoint = "users/?is_active=true";

    if (params) {
      // Convert URLSearchParams to a proper object
      const paramsObj: Record<string, string> = {};

      // Handle standard URLSearchParams entries
      params.forEach((value, key) => {
        // Skip numeric keys that might appear in malformed params
        if (/^\d+$/.test(key)) {
          return;
        }
        paramsObj[key] = value;
      });

      // Handle comma-separated format as fallback
      const paramsString = params.toString();
      if (paramsString.includes(",")) {
        const parts = paramsString.split(",");
        for (let i = 0; i < parts.length; i += 2) {
          if (i + 1 < parts.length) {
            const key = parts[i];
            const value = parts[i + 1];
            if (!paramsObj[key]) {
              paramsObj[key] = value;
            }
          }
        }
      }

      // Build query string with proper format
      const queryParts = Object.entries(paramsObj)
        .map(
          ([key, value]) =>
            `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
        )
        .join("&");

      if (queryParts) {
        endpoint += `&${queryParts}`;
      }
    }

    const response = await apiFetch(endpoint);
    const data = await response.json();

    const convertedEmployees = data.results.map((emp: any) => ({
      id: emp.id,
      full_name: emp.full_name || `${emp.first_name} ${emp.last_name}`,
      emp_id: emp.emp_id || "",
      email: emp.email || "",
      department: emp.department?.department_name || "",
      designation: emp.designation || "",
      basic_salary: emp.basic_salary || 0,
      is_active: emp.is_active,
    }));

    return {
      results: convertedEmployees,
      count: data.count,
      next: data.next,
    };
  } catch (error) {
    console.error("Error fetching employees:", error);
    throw error;
  }
}

// ========== DEPRECATED VERSION - KEPT FOR BACKWARD COMPATIBILITY ==========
/**
 * @deprecated Use getActiveEmployeesPaginated instead for better performance with large datasets
 */
export async function getActiveEmployees(
  params?: URLSearchParams,
): Promise<T.EmployeeDetails[]> {
  console.warn(
    "getActiveEmployees is deprecated and will load ALL employees. " +
      "Use getActiveEmployeesPaginated for better performance with large datasets.",
  );

  try {
    let allEmployees: T.EmployeeDetails[] = [];
    let nextUrl: string | null = `users/?is_active=true`;

    if (params) {
      nextUrl = `users/?${params.toString()}`;
    }

    while (nextUrl) {
      const response = await apiFetch(nextUrl);
      const data = await response.json();

      const pageEmployees = data.results.map(convertToEmployeeDetails);
      allEmployees = [...allEmployees, ...pageEmployees];
      nextUrl = data.next;
    }

    return allEmployees;
  } catch (error) {
    console.error("Error fetching active employees:", error);
    throw error;
  }
}

export async function getPaymentBankAccounts(): Promise<T.BankAccount[]> {
  try {
    const response = await getBankAccounts();
    const rawAccounts = response.results || [];
    const paymentAccounts = rawAccounts.filter(
      (acc: FinancialBankAccount) => !acc.is_default_clearing_account,
    );
    return paymentAccounts.map((acc: FinancialBankAccount) => ({
      ...acc,
      bank_name: acc.bank_details.name,
      bank_details: acc.bank_details,
      bank: acc.bank,
    })) as T.BankAccount[];
  } catch (error) {
    console.error("Error fetching payment bank accounts:", error);
    throw error;
  }
}

export async function getEmployeeDetails(
  id: number,
): Promise<T.EmployeeDetails> {
  try {
    const response = await apiFetch(`/users/${id}/`);
    const employeeData = await response.json();

    return convertToEmployeeDetails(employeeData);
  } catch (error) {
    console.error("Error fetching employee details:", error);
    throw error;
  }
}

export async function bulkGeneratePayroll(payload: {
  period_id: number;
  employee_ids: number[];
}): Promise<T.GeneratePayrollResult> {
  try {
    const response = await apiFetch("/payroll/payslips/bulk-generate/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error in bulk payroll generation:", error);
    throw error;
  }
}

export async function bulkMarkAsPaid(payload: {
  payslip_ids: number[];
  bank_account_id: number;
  payment_date: string;
}): Promise<any> {
  try {
    const response = await apiFetch("/payroll/payslips/bulk-mark-as-paid/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error in bulk payment:", error);
    throw error;
  }
}

export async function bulkDeletePayslips(payload: {
  payslip_ids: number[];
}): Promise<any> {
  try {
    const response = await apiFetch("/payroll/payslips/bulk-delete/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error("Error in bulk deletion:", error);
    throw error;
  }
}
