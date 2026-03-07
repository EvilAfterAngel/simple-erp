//app\(protected)\HR\payroll-management\actions\payroll-actions.ts
'use server';

import * as T from '../types/payroll-types';
import { adaptEmployee, adaptPayrollPeriod } from '../utils/adapters';
import { apiFetch } from "./server-fetch";
import { getBankAccounts } from "@/app/(protected)/Accounts/bank/actions/bankaccountActions";
import { BankAccount as FinancialBankAccount } from "@/app/(protected)/Accounts/bank/types/bankaccountTypes";

// Helper for month names
const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
];

// --- Standardized Filtering Helper ---
const createQueryString = (params?: T.FilterParams | URLSearchParams): string => {
    let searchParams: URLSearchParams;
    
    if (params instanceof URLSearchParams) {
        searchParams = params;
    } else {
        searchParams = new URLSearchParams();
        if (params) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    searchParams.append(key, value.toString());
                }
            });
        }
    }
    
    const queryString = searchParams.toString();
    return queryString ? `?${queryString}` : '';
};

// --- Payroll Period Actions ---
export async function getPayrollPeriods(params?: URLSearchParams): Promise<T.PaginatedResponse<T.PayrollPeriod>> {
  try {
    const queryString = params ? `?${params.toString()}` : '';
    const response = await apiFetch(`/payroll/periods/${queryString}`);
    const data = await response.json();
    
    // Adapt the data
    if (data.results) {
      data.results = data.results.map(adaptPayrollPeriod);
    }
    
    return data;
  } catch (error) {
    console.error('Error fetching payroll periods:', error);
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
            name: period.name || `${MONTH_NAMES[period.month - 1]} ${period.year}`
        };
    } catch (error) {
        console.error('Error fetching payroll period:', error);
        throw error;
    }
}

export async function createPayrollPeriod(payload: T.CreatePayrollPeriodPayload): Promise<T.PayrollPeriod> {
    try {
        const response = await apiFetch('/payroll/periods/', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error creating payroll period:', error);
        throw error;
    }
}

export async function updatePayrollPeriod(
    id: number, 
    payload: T.UpdatePayrollPeriodPayload
): Promise<T.PayrollPeriod> {
    try {
        const response = await apiFetch(`/payroll/periods/${id}/`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error updating payroll period:', error);
        throw error;
    }
}

export async function deletePayrollPeriod(id: number): Promise<void> {
    try {
        await apiFetch(`/payroll/periods/${id}/`, {
            method: 'DELETE',
        });
    } catch (error) {
        console.error('Error deleting payroll period:', error);
        throw error;
    }
}

export async function lockPayrollPeriod(id: number): Promise<T.PayrollPeriod> {
    return updatePayrollPeriod(id, { is_locked: true });
}

export async function unlockPayrollPeriod(id: number): Promise<T.PayrollPeriod> {
    return updatePayrollPeriod(id, { is_locked: false });
}

// --- Payslip Actions ---
export async function getPayslips(params?: T.FilterParams | URLSearchParams): Promise<T.PayslipListResponse> {
    try {
        const queryString = createQueryString(params);
        const response = await apiFetch(`/payroll/payslips/${queryString}`);
        return await response.json();
    } catch (error) {
        console.error('Error fetching payslips:', error);
        throw error;
    }
}

export async function getPayslipById(id: number): Promise<T.Payslip> {
    try {
        const response = await apiFetch(`/payroll/payslips/${id}/`);
        return await response.json();
    } catch (error) {
        console.error('Error fetching payslip:', error);
        throw error;
    }
}

export async function generatePayroll(payload: T.GeneratePayrollPayload): Promise<T.GeneratePayrollResult> {
  try {
    const response = await apiFetch('/payroll/payslips/generate-payroll/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    
    return await response.json();
  } catch (error) {
    console.error('Error generating payroll:', error);
    throw error;
  }
}

export async function markPayslipAsPaid(
    payslipId: number, 
    payload: T.MarkAsPaidPayload
): Promise<T.Payslip> {
    try {
        const response = await apiFetch(`/payroll/payslips/${payslipId}/mark-as-paid/`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error marking payslip as paid:', error);
        throw error;
    }
}

export async function cancelPayslip(payslipId: number): Promise<T.Payslip> {
    try {
        const response = await apiFetch(`/payroll/payslips/${payslipId}/cancel/`, {
            method: 'POST',
        });
        return await response.json();
    } catch (error) {
        console.error('Error cancelling payslip:', error);
        throw error;
    }
}

export async function deletePayslip(id: number): Promise<void> {
    try {
        await apiFetch(`/payroll/payslips/${id}/`, {
            method: 'DELETE',
        });
    } catch (error) {
        console.error('Error deleting payslip:', error);
        throw error;
    }
}

// --- Salary Structure Actions ---
export async function getSalaryStructures(params?: T.FilterParams | URLSearchParams): Promise<T.PaginatedResponse<T.SalaryStructure>> {
  const queryString = createQueryString(params);
  const response = await apiFetch(`/payroll/salary-structures/${queryString}`);
  return response.json();
}

export async function getSalaryStructure(id: number): Promise<T.SalaryStructure> {
    try {
        const response = await apiFetch(`/payroll/salary-structures/${id}/`);
        return await response.json();
    } catch (error) {
        console.error('Error fetching salary structure:', error);
        throw error;
    }
}

export async function createSalaryStructure(payload: any): Promise<T.SalaryStructure> {
    try {
        const response = await apiFetch('/payroll/salary-structures/', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error creating salary structure:', error);
        throw error;
    }
}

export async function updateSalaryStructure(id: number, payload: any): Promise<T.SalaryStructure> {
    try {
        const response = await apiFetch(`/payroll/salary-structures/${id}/`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error updating salary structure:', error);
        throw error;
    }
}

export async function deleteSalaryStructure(id: number): Promise<void> {
    try {
        await apiFetch(`/payroll/salary-structures/${id}/`, {
            method: 'DELETE',
        });
    } catch (error) {
        console.error('Error deleting salary structure:', error);
        throw error;
    }
}

// FIX: Change this function to return the full paginated response (or its count)
// For dashboard metrics, getting the count is most efficient.
// We will change the component logic to read the count from the response object.
export async function getEmployeesWithoutStructure(): Promise<T.PaginatedResponse<T.MinimalUser>> {
    try {
        // We fetch the first page, but the important metric is 'count'
        const response = await apiFetch('/payroll/salary-structures/employees-without-structure/');
        
        // Return the whole paginated object
        return await response.json();
    } catch (error) {
        console.error('Error fetching employees without structure:', error);
        // On error, return a default paginated response object
        return { count: 0, results: [], next: null, previous: null };
    }
}

// --- Allowance & Deduction Actions ---
export async function getAllowances(params?: T.FilterParams | URLSearchParams): Promise<T.PaginatedResponse<T.Allowance>> {
    try {
        const queryString = createQueryString(params); 
        const response = await apiFetch(`/payroll/allowances/${queryString}`);
        const data = await response.json();
        return data; // Return the full response
    } catch (error) {
        console.error('Error fetching allowances:', error);
        throw error;
    }
}

export async function getAllowance(id: number): Promise<T.Allowance> {
    try {
        const response = await apiFetch(`/payroll/allowances/${id}/`);
        return await response.json();
    } catch (error) {
        console.error('Error fetching allowance:', error);
        throw error;
    }
}

export async function createAllowance(payload: any): Promise<T.Allowance> {
    try {
        const response = await apiFetch('/payroll/allowances/', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error creating allowance:', error);
        throw error;
    }
}

export async function updateAllowance(id: number, payload: any): Promise<T.Allowance> {
    try {
        const response = await apiFetch(`/payroll/allowances/${id}/`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error updating allowance:', error);
        throw error;
    }
}

export async function deleteAllowance(id: number): Promise<void> {
    try {
        await apiFetch(`/payroll/allowances/${id}/`, {
            method: 'DELETE',
        });
    } catch (error) {
        console.error('Error deleting allowance:', error);
        throw error;
    }
}

export async function getDeductions(params?: T.FilterParams | URLSearchParams): Promise<T.PaginatedResponse<T.Deduction>> {
    try {
        const queryString = createQueryString(params); 
        const response = await apiFetch(`/payroll/deductions/${queryString}`);
        const data = await response.json();
        return data; // Return the full response
    } catch (error) {
        console.error('Error fetching deductions:', error);
        throw error;
    }
}

export async function getDeduction(id: number): Promise<T.Deduction> {
    try {
        const response = await apiFetch(`/payroll/deductions/${id}/`);
        return await response.json();
    } catch (error) {
        console.error('Error fetching deduction:', error);
        throw error;
    }
}

export async function createDeduction(payload: any): Promise<T.Deduction> {
    try {
        const response = await apiFetch('/payroll/deductions/', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error creating deduction:', error);
        throw error;
    }
}

export async function updateDeduction(id: number, payload: any): Promise<T.Deduction> {
    try {
        const response = await apiFetch(`/payroll/deductions/${id}/`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error updating deduction:', error);
        throw error;
    }
}

export async function deleteDeduction(id: number): Promise<void> {
    try {
        await apiFetch(`/payroll/deductions/${id}/`, {
            method: 'DELETE',
        });
    } catch (error) {
        console.error('Error deleting deduction:', error);
        throw error;
    }
}

// --- Summary & Activity Actions ---
export async function getPayrollSummary(periodId?: number): Promise<T.PayrollSummary> {
  try {
    // The backend PayslipViewSet.summary handles filtering if periodId is passed.
    const url = periodId ? `payroll/payslips/summary/?period=${periodId}` : 'payroll/payslips/summary/';
    const response = await apiFetch(url);
    
    return await response.json();
  } catch (error) {
    console.error('Error fetching payroll summary:', error);
    throw error;
  }
}

export async function getRecentPayrollActivity(): Promise<T.RecentActivityResponse> {
  try {
    const response = await apiFetch('payroll/payslips/recent_activity/');
    return await response.json();
  } catch (error) {
    console.error('Error fetching recent activity:', error);
    throw error;
  }
}

export async function getActiveEmployees(params?: URLSearchParams): Promise<T.Employee[]> {
  try {
    let allEmployees: T.Employee[] = [];
    let nextUrl: string | null = `users/?is_active=true`;
    
    // If custom params provided, use them
    if (params) {
      nextUrl = `users/?${params.toString()}`;
    }
    
    // Fetch all pages recursively
    while (nextUrl) {
      const response = await apiFetch(nextUrl);
      const data = await response.json();
      
      // Extract and adapt results from current page
      const pageEmployees = data.results || [];
      allEmployees = [...allEmployees, ...pageEmployees.map(adaptEmployee)];
      
      // Get next page URL
      nextUrl = data.next;
      
      // If next URL is relative, prepend base URL
      if (nextUrl && !nextUrl.startsWith('http')) {
        // You might need to adjust this based on your apiFetch implementation
        // If apiFetch handles relative URLs, you can just use nextUrl as is
      }
    }
    
    return allEmployees;
  } catch (error) {
    console.error('Error fetching active employees:', error);
    throw error;
  }
}

export async function getPaymentBankAccounts(): Promise<T.BankAccount[]> {
    try {
        // getBankAccounts returns a paginated object { results: [...], count: ... }
        const response = await getBankAccounts();
        const rawAccounts = response.results || [];

        // FIXED: Added explicit type (acc: FinancialBankAccount)
        const paymentAccounts = rawAccounts.filter((acc: FinancialBankAccount) => !acc.is_default_clearing_account);

        // FIXED: Added explicit type (acc: FinancialBankAccount)
        return paymentAccounts.map((acc: FinancialBankAccount) => ({
            ...acc,
            bank_name: acc.bank_details.name,
            bank_details: acc.bank_details,
            bank: acc.bank,
        })) as T.BankAccount[];
        
    } catch (error) {
        console.error('Error fetching payment bank accounts:', error);
        throw error;
    }
}
export async function getEmployeeDetails(id: number): Promise<T.Employee> {
    try {
        const response = await apiFetch(`/users/${id}/`);
        const employeeData = await response.json();
        
        return {
            ...employeeData,
            // Ensure all required fields are present
            emp_id: employeeData.emp_id || '',
            full_name: employeeData.full_name || '',
            email: employeeData.email || '',
        };
    } catch (error) {
        console.error('Error fetching employee details:', error);
        throw error;
    }
}

export async function bulkGeneratePayroll(payload: {
  period_id: number;
  employee_ids: number[];
}): Promise<T.GeneratePayrollResult> {
  try {
    const response = await apiFetch('/payroll/payslips/bulk-generate-payroll/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Error in bulk payroll generation:', error);
    throw error;
  }
}

export async function bulkMarkAsPaid(payload: {
  payslip_ids: number[];
  bank_account_id: number;
  payment_date: string;
}): Promise<any> {
  try {
    const response = await apiFetch('/payroll/payslips/bulk-mark-as-paid/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Error in bulk payment:', error);
    throw error;
  }
}

export async function bulkDeletePayslips(payload: {
  payslip_ids: number[];
}): Promise<any> {
  try {
    const response = await apiFetch('/payroll/payslips/bulk-delete/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return await response.json();
  } catch (error) {
    console.error('Error in bulk deletion:', error);
    throw error;
  }
}